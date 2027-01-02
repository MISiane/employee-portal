const pool = require('../config/database');
const { notify, notifyMany } = require('../utils/notify');
const { validateRoundInput, validateBlurb, findLeaders, percent } = require('../utils/eotm');

// Employee of the Month.
//
// Privacy rule: who voted for whom is never returned by any endpoint, not even
// to admins. HR sees totals per nominee and who has voted, nothing else.

const isAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied. Admin only.' });
  next();
};

const PERSON = `ep.first_name, ep.last_name, ep.department, ep.position, u.avatar_url, ep.avatar_seed`;
const ROUND_COLUMNS = `r.id, TO_CHAR(r.period_month, 'YYYY-MM-DD') AS period_month, r.status,
  r.opens_at, r.closes_at, r.result_visibility, r.winner_user_id, r.winner_note,
  r.eligible_voters, r.total_votes, r.opened_at, r.closed_at, r.announced_at`;

const isDuplicate = (e) => e && e.code === '23505';
const asId = (v) => (/^\d+$/.test(String(v)) ? Number(v) : null);

const activeUserIds = async (db = pool) =>
  (await db.query('SELECT id FROM users WHERE is_active = true')).rows.map((r) => r.id);

const monthLabel = (ymd) =>
  new Date(`${ymd}T00:00:00Z`).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

const loadRound = async (id, db = pool) =>
  (await db.query(`SELECT ${ROUND_COLUMNS} FROM eotm_rounds r WHERE r.id = $1`, [id])).rows[0];

// Nominees with their vote totals (admin and results only).
const nomineesWithCounts = async (roundId, db = pool) =>
  (await db.query(
    `SELECT n.id, n.user_id, n.blurb, ${PERSON}, COUNT(v.id)::int AS votes
     FROM eotm_nominees n
     JOIN users u ON u.id = n.user_id
     JOIN employee_profiles ep ON ep.user_id = n.user_id
     LEFT JOIN eotm_votes v ON v.nominee_id = n.id
     WHERE n.round_id = $1
     GROUP BY n.id, u.avatar_url, ep.first_name, ep.last_name, ep.department, ep.position, ep.avatar_seed
     ORDER BY ep.first_name, ep.last_name`,
    [roundId]
  )).rows;

// ---------- employee endpoints ----------

// GET /api/eotm/current - the round that is collecting votes, if any
const getCurrent = async (req, res) => {
  try {
    const r = await pool.query(`SELECT ${ROUND_COLUMNS} FROM eotm_rounds r WHERE r.status = 'open'`);
    const round = r.rows[0];
    if (!round) return res.json({ round: null });

    // Each voter sees the nominees in their own fixed order, so nobody is always first.
    const nominees = (await pool.query(
      `SELECT n.id, n.user_id, n.blurb, ${PERSON}
       FROM eotm_nominees n
       JOIN users u ON u.id = n.user_id
       JOIN employee_profiles ep ON ep.user_id = n.user_id
       WHERE n.round_id = $1
       ORDER BY md5(n.id::text || ':' || $2::text)`,
      [round.id, String(req.user.id)]
    )).rows;

    const mine = (await pool.query(
      'SELECT nominee_id FROM eotm_votes WHERE round_id = $1 AND voter_id = $2',
      [round.id, req.user.id]
    )).rows[0];

    const ended = !!round.closes_at && new Date(round.closes_at) <= new Date();
    res.json({
      round: {
        id: round.id,
        period_month: round.period_month,
        opens_at: round.opens_at,
        closes_at: round.closes_at,
        voting_ended: ended,
      },
      nominees,
      my_vote: mine ? mine.nominee_id : null,
      i_am_nominee: nominees.some((n) => n.user_id === req.user.id),
    });
  } catch (error) {
    console.error('Error in getCurrent:', error);
    res.status(500).json({ error: 'Could not load the voting page' });
  }
};

// POST /api/eotm/vote  { nominee_id }  - a vote can be changed until voting closes
const castVote = async (req, res) => {
  const nomineeId = asId(req.body && req.body.nominee_id);
  if (!nomineeId) return res.status(400).json({ error: 'Choose a nominee to vote for.' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // FOR SHARE: the round cannot be closed by HR while this vote is being saved.
    const round = (await client.query(
      `SELECT id, closes_at FROM eotm_rounds WHERE status = 'open' FOR SHARE`
    )).rows[0];
    if (!round) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Voting is not open right now.' });
    }
    if (round.closes_at && new Date(round.closes_at) <= new Date()) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Voting has ended.' });
    }
    const nominee = (await client.query(
      'SELECT id, user_id FROM eotm_nominees WHERE id = $1 AND round_id = $2',
      [nomineeId, round.id]
    )).rows[0];
    if (!nominee) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'That person is not a nominee in this round.' });
    }
    if (nominee.user_id === req.user.id) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'You cannot vote for yourself.' });
    }
    await client.query(
      `INSERT INTO eotm_votes (round_id, voter_id, nominee_id, nominee_user_id)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (round_id, voter_id)
       DO UPDATE SET nominee_id = EXCLUDED.nominee_id,
                     nominee_user_id = EXCLUDED.nominee_user_id,
                     updated_at = CURRENT_TIMESTAMP`,
      [round.id, req.user.id, nominee.id, nominee.user_id]
    );
    await client.query('COMMIT');
    res.json({ my_vote: nominee.id });
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch (e) { /* already rolled back */ }
    console.error('Error in castVote:', error);
    res.status(500).json({ error: 'Could not save your vote' });
  } finally {
    client.release();
  }
};

// Builds what employees may see about an announced round.
const publicResult = async (round) => {
  const winner = (await pool.query(
    `SELECT u.id AS user_id, ${PERSON}
     FROM users u JOIN employee_profiles ep ON ep.user_id = u.id
     WHERE u.id = $1`,
    [round.winner_user_id]
  )).rows[0];
  const nominee = (await pool.query(
    'SELECT blurb FROM eotm_nominees WHERE round_id = $1 AND user_id = $2',
    [round.id, round.winner_user_id]
  )).rows[0];

  const result = {
    round_id: round.id,
    period_month: round.period_month,
    month_label: monthLabel(round.period_month),
    announced_at: round.announced_at,
    winner: winner ? { ...winner, blurb: nominee ? nominee.blurb : null } : null,
    note: round.winner_note,
    visibility: round.result_visibility,
  };
  if (round.result_visibility !== 'winner') {
    result.participation = {
      voted: round.total_votes,
      eligible: round.eligible_voters,
      percent: percent(round.total_votes, round.eligible_voters),
    };
  }
  if (round.result_visibility === 'full') {
    result.nominees = (await nomineesWithCounts(round.id))
      .map(({ id, user_id, first_name, last_name, department, votes }) => ({ id, user_id, first_name, last_name, department, votes }))
      .sort((a, b) => b.votes - a.votes);
  }
  return result;
};

// GET /api/eotm/winner - the latest announced winner (the dashboard highlight)
const getWinner = async (req, res) => {
  try {
    const round = (await pool.query(
      `SELECT ${ROUND_COLUMNS} FROM eotm_rounds r
       WHERE r.status = 'announced' ORDER BY r.period_month DESC, r.announced_at DESC LIMIT 1`
    )).rows[0];
    if (!round) return res.json({ result: null });
    res.json({ result: await publicResult(round) });
  } catch (error) {
    console.error('Error in getWinner:', error);
    res.status(500).json({ error: 'Could not load the winner' });
  }
};

// GET /api/eotm/winners?limit=12 - past winners, newest first (names only, no counts)
const listWinners = async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 60);
    const rows = (await pool.query(
      `SELECT r.id AS round_id, TO_CHAR(r.period_month, 'YYYY-MM-DD') AS period_month,
              u.id AS user_id, ${PERSON}
       FROM eotm_rounds r
       JOIN users u ON u.id = r.winner_user_id
       JOIN employee_profiles ep ON ep.user_id = u.id
       WHERE r.status = 'announced'
       ORDER BY r.period_month DESC LIMIT $1`,
      [limit]
    )).rows;
    res.json({ winners: rows.map((w) => ({ ...w, month_label: monthLabel(w.period_month) })) });
  } catch (error) {
    console.error('Error in listWinners:', error);
    res.status(500).json({ error: 'Could not load past winners' });
  }
};

// ---------- admin endpoints ----------

// GET /api/eotm/rounds
const listRounds = async (req, res) => {
  try {
    const rows = (await pool.query(
      `SELECT ${ROUND_COLUMNS},
              (SELECT COUNT(*)::int FROM eotm_nominees n WHERE n.round_id = r.id) AS nominee_count,
              (SELECT COUNT(*)::int FROM eotm_votes v WHERE v.round_id = r.id) AS vote_count,
              wp.first_name AS winner_first_name, wp.last_name AS winner_last_name
       FROM eotm_rounds r
       LEFT JOIN employee_profiles wp ON wp.user_id = r.winner_user_id
       ORDER BY r.period_month DESC`
    )).rows;
    res.json({ rounds: rows });
  } catch (error) {
    console.error('Error in listRounds:', error);
    res.status(500).json({ error: 'Could not load the rounds' });
  }
};

// GET /api/eotm/rounds/:id - totals, turnout and who has voted (never who they chose)
const getRound = async (req, res) => {
  const id = asId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid round' });
  try {
    const round = await loadRound(id);
    if (!round) return res.status(404).json({ error: 'Round not found' });

    const nominees = await nomineesWithCounts(id);
    const voted = (await pool.query(
      `SELECT v.voter_id AS user_id, ep.first_name, ep.last_name, ep.department, v.updated_at AS voted_at
       FROM eotm_votes v JOIN employee_profiles ep ON ep.user_id = v.voter_id
       WHERE v.round_id = $1 ORDER BY ep.first_name, ep.last_name`,
      [id]
    )).rows;

    const eligible = round.eligible_voters != null ? round.eligible_voters : (await activeUserIds()).length;
    const totalVotes = round.total_votes != null ? round.total_votes : voted.length;
    const { top, leaders, tie } = findLeaders(nominees);

    res.json({
      round,
      nominees,
      turnout: { voted: totalVotes, eligible, percent: percent(totalVotes, eligible) },
      voted_users: voted,
      leaders: { top, user_ids: leaders, tie },
    });
  } catch (error) {
    console.error('Error in getRound:', error);
    res.status(500).json({ error: 'Could not load the round' });
  }
};

// POST /api/eotm/rounds  { period_month, opens_at?, closes_at?, result_visibility? }
const createRound = async (req, res) => {
  const checked = validateRoundInput(req.body);
  if (checked.error) return res.status(400).json({ error: checked.error });
  const v = checked.value;
  if (v.opens_at && v.closes_at && new Date(v.closes_at) <= new Date(v.opens_at)) {
    return res.status(400).json({ error: 'Voting must end after it starts.' });
  }
  try {
    const result = await pool.query(
      `INSERT INTO eotm_rounds (period_month, opens_at, closes_at, result_visibility, created_by)
       VALUES ($1, $2, $3, COALESCE($4, 'participation'), $5) RETURNING id`,
      [v.period_month, v.opens_at || null, v.closes_at || null, v.result_visibility || null, req.user.id]
    );
    res.status(201).json({ round: await loadRound(result.rows[0].id) });
  } catch (error) {
    if (isDuplicate(error)) return res.status(409).json({ error: 'There is already a round for that month.' });
    console.error('Error in createRound:', error);
    res.status(500).json({ error: 'Could not create the round' });
  }
};

// PUT /api/eotm/rounds/:id - dates and result visibility (the month only while still a draft)
const updateRound = async (req, res) => {
  const id = asId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid round' });
  const checked = validateRoundInput(req.body, { partial: true });
  if (checked.error) return res.status(400).json({ error: checked.error });
  try {
    const round = await loadRound(id);
    if (!round) return res.status(404).json({ error: 'Round not found' });
    if (round.status === 'announced') return res.status(409).json({ error: 'This round is already announced.' });
    const v = checked.value;
    if (v.period_month && round.status !== 'draft') {
      return res.status(409).json({ error: 'The month can only be changed while the round is a draft.' });
    }
    const opens = 'opens_at' in v ? v.opens_at : round.opens_at;
    const closes = 'closes_at' in v ? v.closes_at : round.closes_at;
    if (opens && closes && new Date(closes) <= new Date(opens)) {
      return res.status(400).json({ error: 'Voting must end after it starts.' });
    }
    await pool.query(
      `UPDATE eotm_rounds SET
         period_month = COALESCE($2, period_month),
         opens_at = CASE WHEN $3 THEN $4::timestamptz ELSE opens_at END,
         closes_at = CASE WHEN $5 THEN $6::timestamptz ELSE closes_at END,
         result_visibility = COALESCE($7, result_visibility)
       WHERE id = $1`,
      [id, v.period_month || null, 'opens_at' in v, v.opens_at || null, 'closes_at' in v, v.closes_at || null, v.result_visibility || null]
    );
    res.json({ round: await loadRound(id) });
  } catch (error) {
    if (isDuplicate(error)) return res.status(409).json({ error: 'There is already a round for that month.' });
    console.error('Error in updateRound:', error);
    res.status(500).json({ error: 'Could not update the round' });
  }
};

// DELETE /api/eotm/rounds/:id - drafts only
const deleteRound = async (req, res) => {
  const id = asId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid round' });
  try {
    const result = await pool.query(`DELETE FROM eotm_rounds WHERE id = $1 AND status = 'draft'`, [id]);
    if (result.rowCount === 0) {
      const round = await loadRound(id);
      if (!round) return res.status(404).json({ error: 'Round not found' });
      return res.status(409).json({ error: 'Only a draft round can be deleted.' });
    }
    res.json({ message: 'Round deleted' });
  } catch (error) {
    console.error('Error in deleteRound:', error);
    res.status(500).json({ error: 'Could not delete the round' });
  }
};

// POST /api/eotm/rounds/:id/nominees  { user_id, blurb? } - drafts only
const addNominee = async (req, res) => {
  const id = asId(req.params.id);
  const userId = asId(req.body && req.body.user_id);
  if (!id || !userId) return res.status(400).json({ error: 'Choose an employee to nominate.' });
  const blurb = validateBlurb(req.body.blurb);
  if (blurb.error) return res.status(400).json({ error: blurb.error });
  try {
    const round = await loadRound(id);
    if (!round) return res.status(404).json({ error: 'Round not found' });
    if (round.status !== 'draft') return res.status(409).json({ error: 'Nominees can only be changed while the round is a draft.' });
    const person = (await pool.query(
      `SELECT u.id FROM users u JOIN employee_profiles ep ON ep.user_id = u.id
       WHERE u.id = $1 AND u.is_active = true`,
      [userId]
    )).rows[0];
    if (!person) return res.status(400).json({ error: 'That employee is not active.' });
    const result = await pool.query(
      `INSERT INTO eotm_nominees (round_id, user_id, blurb) VALUES ($1, $2, $3) RETURNING id`,
      [id, userId, blurb.value]
    );
    res.status(201).json({ nominee_id: result.rows[0].id });
  } catch (error) {
    if (isDuplicate(error)) return res.status(409).json({ error: 'That employee is already a nominee.' });
    console.error('Error in addNominee:', error);
    res.status(500).json({ error: 'Could not add the nominee' });
  }
};

// PUT /api/eotm/rounds/:id/nominees/:nid  { blurb }
const updateNominee = async (req, res) => {
  const id = asId(req.params.id);
  const nid = asId(req.params.nid);
  if (!id || !nid) return res.status(400).json({ error: 'Invalid nominee' });
  const blurb = validateBlurb(req.body && req.body.blurb);
  if (blurb.error) return res.status(400).json({ error: blurb.error });
  try {
    const round = await loadRound(id);
    if (!round) return res.status(404).json({ error: 'Round not found' });
    if (round.status === 'announced') return res.status(409).json({ error: 'This round is already announced.' });
    const result = await pool.query(
      'UPDATE eotm_nominees SET blurb = $3 WHERE id = $1 AND round_id = $2',
      [nid, id, blurb.value]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: 'Nominee not found' });
    res.json({ message: 'Saved' });
  } catch (error) {
    console.error('Error in updateNominee:', error);
    res.status(500).json({ error: 'Could not save the note' });
  }
};

// DELETE /api/eotm/rounds/:id/nominees/:nid - drafts only (removing later would discard votes)
const removeNominee = async (req, res) => {
  const id = asId(req.params.id);
  const nid = asId(req.params.nid);
  if (!id || !nid) return res.status(400).json({ error: 'Invalid nominee' });
  try {
    const round = await loadRound(id);
    if (!round) return res.status(404).json({ error: 'Round not found' });
    if (round.status !== 'draft') return res.status(409).json({ error: 'Nominees can only be changed while the round is a draft.' });
    const result = await pool.query('DELETE FROM eotm_nominees WHERE id = $1 AND round_id = $2', [nid, id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Nominee not found' });
    res.json({ message: 'Nominee removed' });
  } catch (error) {
    console.error('Error in removeNominee:', error);
    res.status(500).json({ error: 'Could not remove the nominee' });
  }
};

// POST /api/eotm/rounds/:id/open - draft -> open (needs two nominees, one open round at a time)
const openRound = async (req, res) => {
  const id = asId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid round' });
  try {
    const round = await loadRound(id);
    if (!round) return res.status(404).json({ error: 'Round not found' });
    if (round.status !== 'draft') return res.status(409).json({ error: 'Only a draft round can be opened.' });
    const count = (await pool.query('SELECT COUNT(*)::int AS n FROM eotm_nominees WHERE round_id = $1', [id])).rows[0].n;
    if (count < 2) return res.status(400).json({ error: 'Add at least two nominees before opening voting.' });
    if (round.closes_at && new Date(round.closes_at) <= new Date()) {
      return res.status(400).json({ error: 'The voting end time has already passed. Change it first.' });
    }
    try {
      await pool.query(
        `UPDATE eotm_rounds SET status = 'open', opened_at = CURRENT_TIMESTAMP WHERE id = $1 AND status = 'draft'`,
        [id]
      );
    } catch (error) {
      if (isDuplicate(error)) return res.status(409).json({ error: 'Another round is already open. Close it first.' });
      throw error;
    }
    const opened = await loadRound(id);
    notifyMany(await activeUserIds(), 'eotm', 'Employee of the Month voting is open',
      `Vote for ${monthLabel(opened.period_month)}'s Employee of the Month.`).catch(() => {});
    res.json({ round: opened });
  } catch (error) {
    console.error('Error in openRound:', error);
    res.status(500).json({ error: 'Could not open voting' });
  }
};

// POST /api/eotm/rounds/:id/close - open -> closed, and the turnout is recorded
const closeRound = async (req, res) => {
  const id = asId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid round' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // FOR UPDATE waits for any vote being saved, then blocks new ones until we commit.
    const round = (await client.query('SELECT status FROM eotm_rounds WHERE id = $1 FOR UPDATE', [id])).rows[0];
    if (!round) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Round not found' }); }
    if (round.status !== 'open') { await client.query('ROLLBACK'); return res.status(409).json({ error: 'Only an open round can be closed.' }); }
    const eligible = (await activeUserIds(client)).length;
    const votes = (await client.query(
      `SELECT COUNT(*)::int AS n FROM eotm_votes v JOIN users u ON u.id = v.voter_id
       WHERE v.round_id = $1 AND u.is_active = true`, [id]
    )).rows[0].n;
    await client.query(
      `UPDATE eotm_rounds SET status = 'closed', closed_at = CURRENT_TIMESTAMP,
              eligible_voters = $2, total_votes = $3 WHERE id = $1`,
      [id, eligible, votes]
    );
    await client.query('COMMIT');
    res.json({ round: await loadRound(id) });
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch (e) { /* already rolled back */ }
    console.error('Error in closeRound:', error);
    res.status(500).json({ error: 'Could not close voting' });
  } finally {
    client.release();
  }
};

// POST /api/eotm/rounds/:id/reopen - closed -> open again (a mistake, a late vote). Not after announcing.
const reopenRound = async (req, res) => {
  const id = asId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid round' });
  try {
    const round = await loadRound(id);
    if (!round) return res.status(404).json({ error: 'Round not found' });
    if (round.status !== 'closed') return res.status(409).json({ error: 'Only a closed round can be reopened.' });
    try {
      await pool.query(
        `UPDATE eotm_rounds SET status = 'open', closed_at = NULL, eligible_voters = NULL, total_votes = NULL
         WHERE id = $1 AND status = 'closed'`, [id]
      );
    } catch (error) {
      if (isDuplicate(error)) return res.status(409).json({ error: 'Another round is already open. Close it first.' });
      throw error;
    }
    res.json({ round: await loadRound(id) });
  } catch (error) {
    console.error('Error in reopenRound:', error);
    res.status(500).json({ error: 'Could not reopen voting' });
  }
};

// POST /api/eotm/rounds/:id/announce  { winner_user_id, winner_note? }
// HR confirms the winner. It must be the top vote-getter; when tied, HR picks among the tied.
const announceRound = async (req, res) => {
  const id = asId(req.params.id);
  const winnerId = asId(req.body && req.body.winner_user_id);
  if (!id || !winnerId) return res.status(400).json({ error: 'Choose the winner.' });
  const note = validateBlurb(req.body.winner_note);
  if (note.error) return res.status(400).json({ error: note.error });
  try {
    const round = await loadRound(id);
    if (!round) return res.status(404).json({ error: 'Round not found' });
    if (round.status !== 'closed') return res.status(409).json({ error: 'Close voting before announcing the winner.' });

    const { top, leaders } = findLeaders(await nomineesWithCounts(id));
    if (top === 0) return res.status(400).json({ error: 'No votes were cast. Reopen voting or delete the round.' });
    if (!leaders.includes(winnerId)) {
      return res.status(400).json({ error: 'The winner must be the nominee with the most votes (or one of the tied nominees).' });
    }

    const result = await pool.query(
      `UPDATE eotm_rounds SET status = 'announced', winner_user_id = $2, winner_note = $3,
              announced_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND status = 'closed'`,
      [id, winnerId, note.value]
    );
    if (result.rowCount === 0) return res.status(409).json({ error: 'Close voting before announcing the winner.' });

    const label = monthLabel(round.period_month);
    await notify(winnerId, 'eotm', 'You are Employee of the Month!', `Congratulations, you were voted Employee of the Month for ${label}.`);
    const others = (await activeUserIds()).filter((uid) => uid !== winnerId);
    notifyMany(others, 'eotm', 'Employee of the Month announced', `See who won for ${label} on your dashboard.`).catch(() => {});

    res.json({ round: await loadRound(id) });
  } catch (error) {
    console.error('Error in announceRound:', error);
    res.status(500).json({ error: 'Could not announce the winner' });
  }
};

module.exports = {
  isAdmin,
  getCurrent, castVote, getWinner, listWinners,
  listRounds, getRound, createRound, updateRound, deleteRound,
  addNominee, updateNominee, removeNominee,
  openRound, closeRound, reopenRound, announceRound,
};
