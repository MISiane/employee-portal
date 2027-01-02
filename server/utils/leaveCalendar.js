// Rules for the leave calendar: who may see which leave, and how a date range is checked.
// Kept free of database code so the rules can be tested on their own.
//
// Departments are free text on the profile, so they are compared ignoring case and
// surrounding spaces, the same way supervisors are matched to departments.

const TZ = 'Asia/Manila';
const MAX_SPAN_DAYS = 100; // a month grid shows at most 6 weeks; leave room for a list view

const norm = (s) => String(s || '').trim().toLowerCase();

// The people allowed to see more than their own department's approved leave.
//   admin       everything: every department, pending too, with the leave type
//   supervisor  the departments they supervise: approved and pending, with the leave type
//   everyone    their own department: approved leave only, names and dates, no type
const buildScope = ({ role, ownDepartment, supervised = [] }) => ({
  admin: role === 'admin',
  own: norm(ownDepartment),
  supervised: new Set(supervised.map(norm).filter(Boolean)),
});

// Calendar status shown to the viewer: both "waiting" statuses are just "pending".
const calendarStatus = (status) => {
  if (status === 'approved') return 'approved';
  if (status === 'pending' || status === 'pending_supervisor') return 'pending';
  return null; // rejected or anything else never appears
};

// The entry the viewer may see for `row`, or null when they may not see it at all.
// `row` needs: id, user_id, name, department, avatar_url, start_date, end_date, status, leave_type.
const entryFor = (scope, row) => {
  const status = calendarStatus(row.status);
  if (!status) return null;
  const dept = norm(row.department);

  const base = {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    department: String(row.department || '').trim() || null,
    avatar_url: row.avatar_url || null,
    gender: row.gender || null,
    avatar_config: row.avatar_config || null,
    start_date: row.start_date,
    end_date: row.end_date,
    status,
  };

  if (scope.admin) return { ...base, leave_type: row.leave_type };
  if (!dept) return null;
  if (scope.supervised.has(dept)) return { ...base, leave_type: row.leave_type };
  if (dept === scope.own && status === 'approved') return base;
  return null;
};

// Departments (lower-cased) the viewer can see anything of; null means all of them.
const visibleDepartments = (scope) => {
  if (scope.admin) return null;
  const set = new Set(scope.supervised);
  if (scope.own) set.add(scope.own);
  return [...set];
};

const isRealDate = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

const todayInManila = (now = new Date()) => now.toLocaleDateString('en-CA', { timeZone: TZ });

// First and last day of the month `day` (YYYY-MM-DD) is in.
const monthRange = (day) => {
  const [y, m] = day.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const mm = String(m).padStart(2, '0');
  return { from: `${y}-${mm}-01`, to: `${y}-${mm}-${String(last).padStart(2, '0')}` };
};

// Reads ?from=&to= . Both missing: the current month in Manila. Returns { from, to } or { error }.
const parseRange = (query, now = new Date()) => {
  const { from, to } = query || {};
  if (!from && !to) return monthRange(todayInManila(now));
  if (!isRealDate(from) || !isRealDate(to)) {
    return { error: 'from and to must be dates like 2027-01-31' };
  }
  if (from > to) return { error: 'from must not be after to' };
  const days = (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 864e5 + 1;
  if (days > MAX_SPAN_DAYS) return { error: `The range can be at most ${MAX_SPAN_DAYS} days` };
  return { from, to };
};

module.exports = {
  buildScope,
  entryFor,
  visibleDepartments,
  calendarStatus,
  parseRange,
  isRealDate,
  todayInManila,
  monthRange,
  norm,
  MAX_SPAN_DAYS,
};
