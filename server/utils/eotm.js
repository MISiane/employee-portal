// Pure helpers for Employee of the Month (no database), so they are easy to test.

const VISIBILITY = ['winner', 'participation', 'full'];
const BLURB_MAX = 500;

// '2027-01', '2027-01-15' or '2027-01-01' -> '2027-01-01'. Returns null if not a real month.
const normalizeMonth = (value) => {
  if (typeof value !== 'string') return null;
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(value.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12 || year < 2000 || year > 2100) return null;
  return `${m[1]}-${m[2]}-01`;
};

const isValidInstant = (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v));

// Checks the fields HR can set on a round. `partial` is true for updates, where
// a field that is not sent is left alone. Returns { error } or { value }.
const validateRoundInput = (body, { partial = false } = {}) => {
  const input = body && typeof body === 'object' ? body : {};
  const value = {};

  if (input.period_month !== undefined || !partial) {
    const month = normalizeMonth(input.period_month);
    if (!month) return { error: 'Choose the month this round is for (for example 2027-01).' };
    value.period_month = month;
  }

  for (const key of ['opens_at', 'closes_at']) {
    if (input[key] === undefined) continue;
    if (input[key] === null || input[key] === '') {
      value[key] = null;
    } else if (isValidInstant(input[key])) {
      value[key] = new Date(input[key]).toISOString();
    } else {
      return { error: `${key === 'opens_at' ? 'Voting start' : 'Voting end'} is not a valid date and time.` };
    }
  }

  if (input.result_visibility !== undefined) {
    if (!VISIBILITY.includes(input.result_visibility)) {
      return { error: 'Result visibility must be winner, participation or full.' };
    }
    value.result_visibility = input.result_visibility;
  }

  return { value };
};

const validateBlurb = (blurb) => {
  if (blurb === undefined || blurb === null) return { value: null };
  if (typeof blurb !== 'string') return { error: 'The note must be text.' };
  const trimmed = blurb.trim();
  if (trimmed.length > BLURB_MAX) return { error: `Keep the note under ${BLURB_MAX} characters.` };
  return { value: trimmed || null };
};

// rows: [{ user_id, votes }]. Returns who is ahead and whether it is a tie.
const findLeaders = (rows) => {
  const top = rows.reduce((max, r) => Math.max(max, Number(r.votes) || 0), 0);
  if (top === 0) return { top: 0, leaders: [], tie: false };
  const leaders = rows.filter((r) => Number(r.votes) === top).map((r) => r.user_id);
  return { top, leaders, tie: leaders.length > 1 };
};

const percent = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

module.exports = { VISIBILITY, BLURB_MAX, normalizeMonth, validateRoundInput, validateBlurb, findLeaders, percent };
