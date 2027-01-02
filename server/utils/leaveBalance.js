// Keeps leave_balances in step with leave_requests.
//
// Leave balances belong to HR-managed cycles (leave_balance_settings.active_year),
// not to the calendar year. Rows are only created by HR (cycle reset or manual
// edit); a missing row means 0 days.
//
// A leave request "costs" balance only while it is APPROVED and WITH PAY, for
// the number of days between its start and end date (inclusive), charged to the
// cycle active when it was approved and remembered in leave_requests.balance_year.
// Refunds go back to that same cycle.
//
// Whenever a request changes (approve, reject, back to pending, new dates,
// new leave type, with/without pay), applyLeaveBalanceChange() works out what
// the old version had cost and what the new version costs, returns the old
// days and takes the new days. Call it inside the same transaction as the
// UPDATE so a failure rolls both back.

// Column names are fixed here and are the only values ever interpolated into
// SQL. Special and Emergency stay mapped so older requests can still be
// refunded even though new ones can no longer be created.
const FIELD_BY_LEAVE_TYPE = {
  'Vacation Leave': 'vacation_leave',
  'Sick Leave': 'sick_leave',
  'Emergency Leave': 'emergency_leave',
  'Special Leave': 'special_leave',
};

const BALANCE_FIELDS = ['vacation_leave', 'sick_leave', 'emergency_leave', 'special_leave'];

// Calendar parts of a date. pg returns DATE columns as local-midnight Date
// objects; request bodies carry 'YYYY-MM-DD' (or ISO) strings.
const dateParts = (value) => {
  if (value instanceof Date) {
    return { y: value.getFullYear(), m: value.getMonth(), d: value.getDate() };
  }
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));
  if (iso) return { y: Number(iso[1]), m: Number(iso[2]) - 1, d: Number(iso[3]) };
  const parsed = new Date(value);
  return { y: parsed.getFullYear(), m: parsed.getMonth(), d: parsed.getDate() };
};

// Inclusive number of calendar days between two dates.
const countDays = (start, end) => {
  const a = dateParts(start);
  const b = dateParts(end);
  return Math.floor((Date.UTC(b.y, b.m, b.d) - Date.UTC(a.y, a.m, a.d)) / 86400000) + 1;
};

// The HR-managed active cycle. Falls back to the calendar year only while the
// migration that creates the settings table has not run yet.
const getActiveYear = async (db) => {
  try {
    const result = await db.query(`SELECT active_year FROM leave_balance_settings WHERE id = 1`);
    if (result.rows[0]) return result.rows[0].active_year;
  } catch (error) {
    if (error.code !== '42P01') throw error; // undefined_table: migration not applied yet
  }
  return new Date().getFullYear();
};

// Shape returned for an employee/cycle that has no leave_balances row yet.
const zeroBalances = (userId, year) => ({
  user_id: userId == null ? null : Number(userId),
  year,
  vacation_leave: 0,
  sick_leave: 0,
  emergency_leave: 0,
  special_leave: 0,
  updated_at: null,
});

const pickBalance = (row) => ({
  vacation_leave: Number(row?.vacation_leave) || 0,
  sick_leave: Number(row?.sick_leave) || 0,
  emergency_leave: Number(row?.emergency_leave) || 0,
  special_leave: Number(row?.special_leave) || 0,
});

const logBalanceAudit = async (client, { userId, year, changedBy, source, oldValues, newValues }) => {
  await client.query(
    `INSERT INTO leave_balance_audit
       (user_id, year, changed_by, source,
        old_vacation_leave, old_sick_leave, old_emergency_leave, old_special_leave,
        new_vacation_leave, new_sick_leave, new_emergency_leave, new_special_leave)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [
      userId,
      year,
      changedBy ?? null,
      source,
      ...BALANCE_FIELDS.map((field) => oldValues[field]),
      ...BALANCE_FIELDS.map((field) => newValues[field]),
    ]
  );
};

// What a request costs when charged to `year`, or null when it costs nothing.
const deductionFor = (request, year) => {
  if (!request || request.status !== 'approved' || request.leave_pay_type !== 'with_pay') return null;
  const field = FIELD_BY_LEAVE_TYPE[request.leave_type];
  if (!field) return null;
  const days = countDays(request.start_date, request.end_date);
  if (!Number.isFinite(days) || days <= 0) return null;
  return {
    userId: request.user_id,
    year,
    field,
    days,
    leaveType: request.leave_type,
  };
};

const sameDeduction = (a, b) => {
  if (!a || !b) return !a && !b;
  return a.userId === b.userId && a.year === b.year && a.field === b.field && a.days === b.days;
};

class InsufficientBalanceError extends Error {
  constructor(details) {
    super('Insufficient leave balance');
    this.code = 'INSUFFICIENT_BALANCE';
    this.details = details;
  }
}

// `before` and `after` are leave_requests rows (before and after the UPDATE).
// Returns { refunded, deducted, available }:
//   refunded  - the deduction that was returned (or null)
//   deducted  - the deduction that was taken (or null)
//   available - the balance the new deduction was checked against
// Throws InsufficientBalanceError when the new state is WITH PAY but the
// employee does not have enough days; the caller must roll the transaction back.
const applyLeaveBalanceChange = async (client, before, after, { actorId = null } = {}) => {
  const previous = deductionFor(before, before.balance_year ?? dateParts(before.start_date).y);
  const chargedAfter =
    after &&
    after.status === 'approved' &&
    after.leave_pay_type === 'with_pay' &&
    FIELD_BY_LEAVE_TYPE[after.leave_type];
  // A request already charged keeps its cycle; a newly charged one takes the active cycle.
  const next = chargedAfter
    ? deductionFor(after, previous ? previous.year : await getActiveYear(client))
    : null;

  if (sameDeduction(previous, next)) {
    return { refunded: null, deducted: null, available: null };
  }

  let refunded = null;
  if (previous) {
    const row = await client.query(
      `SELECT * FROM leave_balances WHERE user_id = $1 AND year = $2 FOR UPDATE`,
      [previous.userId, previous.year]
    );
    if (!row.rows[0]) {
      console.warn(`No leave_balances row for user ${previous.userId} / ${previous.year}; nothing to refund`);
    } else {
      const oldValues = pickBalance(row.rows[0]);
      const newValues = { ...oldValues, [previous.field]: oldValues[previous.field] + previous.days };
      await client.query(
        `UPDATE leave_balances
         SET ${previous.field} = ${previous.field} + $1, updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $2 AND year = $3`,
        [previous.days, previous.userId, previous.year]
      );
      await logBalanceAudit(client, {
        userId: previous.userId,
        year: previous.year,
        changedBy: actorId,
        source: 'leave_refund',
        oldValues,
        newValues,
      });
      refunded = previous;
    }
  }

  let deducted = null;
  let available = null;
  if (next) {
    const row = await client.query(
      `SELECT * FROM leave_balances WHERE user_id = $1 AND year = $2 FOR UPDATE`,
      [next.userId, next.year]
    );
    const oldValues = pickBalance(row.rows[0]);
    available = oldValues[next.field];

    if (!row.rows[0] || available < next.days) {
      throw new InsufficientBalanceError({
        available: row.rows[0] ? available : 0,
        requested: next.days,
        leave_type: next.leaveType,
        suggested_action: 'without_pay',
      });
    }

    const newValues = { ...oldValues, [next.field]: available - next.days };
    await client.query(
      `UPDATE leave_balances
       SET ${next.field} = ${next.field} - $1, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $2 AND year = $3`,
      [next.days, next.userId, next.year]
    );
    await logBalanceAudit(client, {
      userId: next.userId,
      year: next.year,
      changedBy: actorId,
      source: 'leave_approval',
      oldValues,
      newValues,
    });
    deducted = next;
  }

  // Remember which cycle paid for the request; cleared when it no longer costs anything.
  if (after && after.id) {
    const chargedYear = next ? next.year : null;
    if ((after.balance_year ?? null) !== chargedYear) {
      await client.query(`UPDATE leave_requests SET balance_year = $1 WHERE id = $2`, [chargedYear, after.id]);
      after.balance_year = chargedYear;
    }
  }

  return { refunded, deducted, available };
};

module.exports = {
  FIELD_BY_LEAVE_TYPE,
  countDays,
  deductionFor,
  getActiveYear,
  zeroBalances,
  pickBalance,
  logBalanceAudit,
  applyLeaveBalanceChange,
  InsufficientBalanceError,
};
