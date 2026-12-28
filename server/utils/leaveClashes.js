// "Who else in the department is off on these dates?" for requests waiting to be decided.
//
// A clash is someone ELSE in the same department (matched ignoring case and surrounding
// spaces) whose approved or pending leave overlaps the request's dates. The warning only
// informs the approver; it never blocks a decision.

const norm = (s) => String(s || '').trim().toLowerCase();
const WAITING = ['pending', 'pending_supervisor'];
const MAX_NAMES = 8;

const overlaps = (aStart, aEnd, bStart, bEnd) => aStart <= bEnd && aEnd >= bStart;

// `request` needs: id, user_id, department, start_date, end_date (YYYY-MM-DD).
// `candidates` are other leave rows: id, user_id, name, department, start_date, end_date, status.
// Returns { approved, pending, approved_count, pending_count, total }: the lists hold at most
// MAX_NAMES people each, the counts are the real numbers.
const findClashes = (request, candidates) => {
  const dept = norm(request.department);
  const empty = { approved: [], pending: [], approved_count: 0, pending_count: 0, total: 0 };
  if (!dept) return empty;

  const pick = (c) => ({
    user_id: c.user_id,
    name: c.name,
    start_date: c.start_date,
    end_date: c.end_date,
  });
  const hits = candidates.filter(
    (c) =>
      c.id !== request.id &&
      c.user_id !== request.user_id &&
      norm(c.department) === dept &&
      overlaps(request.start_date, request.end_date, c.start_date, c.end_date)
  );
  const approved = hits.filter((c) => c.status === 'approved');
  const pending = hits.filter((c) => WAITING.includes(c.status));

  // The same person can appear twice (two overlapping requests): count people, not rows.
  const people = (list) => {
    const seen = new Set();
    return list.filter((c) => (seen.has(c.user_id) ? false : seen.add(c.user_id)));
  };
  const a = people(approved);
  const p = people(pending).filter((c) => !a.some((x) => x.user_id === c.user_id));
  return {
    approved: a.slice(0, MAX_NAMES).map(pick),
    pending: p.slice(0, MAX_NAMES).map(pick),
    approved_count: a.length,
    pending_count: p.length,
    total: a.length + p.length,
  };
};

// Adds `clashes` to every row that is waiting for a decision. `db` is the pool.
// One query covers the whole page of rows, however many there are.
const attachClashes = async (db, rows, { deletedFilter = ' AND lr.deleted_at IS NULL' } = {}) => {
  const waiting = rows.filter((r) => WAITING.includes(r.status) && norm(r.department));
  if (waiting.length === 0) return rows;

  const from = waiting.reduce((m, r) => (r.start_date < m ? r.start_date : m), waiting[0].start_date);
  const to = waiting.reduce((m, r) => (r.end_date > m ? r.end_date : m), waiting[0].end_date);
  const departments = [...new Set(waiting.map((r) => norm(r.department)))];

  let result;
  try {
    result = await db.query(
      `SELECT lr.id, lr.user_id, lr.status,
              TO_CHAR(lr.start_date, 'YYYY-MM-DD') AS start_date,
              TO_CHAR(lr.end_date, 'YYYY-MM-DD') AS end_date,
              TRIM(CONCAT(ep.first_name, ' ', ep.last_name)) AS name,
              TRIM(ep.department) AS department
       FROM leave_requests lr
       JOIN users u ON u.id = lr.user_id AND u.is_active = true
       JOIN employee_profiles ep ON ep.user_id = u.id
       WHERE lr.status IN ('approved', 'pending', 'pending_supervisor')
         AND lr.start_date <= $2::date AND lr.end_date >= $1::date
         AND LOWER(TRIM(ep.department)) = ANY($3::text[])${deletedFilter}`,
      [from, to, departments]
    );
  } catch (error) {
    // The warning is a convenience: if it cannot be worked out, the list still loads.
    console.error('Could not check leave clashes:', error.message);
    return rows;
  }

  for (const row of waiting) {
    row.clashes = findClashes(row, result.rows);
  }
  return rows;
};

module.exports = { findClashes, attachClashes, WAITING };
