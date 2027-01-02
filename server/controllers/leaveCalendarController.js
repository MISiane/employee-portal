const pool = require('../config/database');
const { isSupervisorReady, notDeleted } = require('../utils/schema');
const { departmentsSupervisedBy } = require('../utils/supervisors');
const {
  buildScope,
  entryFor,
  visibleDepartments,
  parseRange,
  norm,
} = require('../utils/leaveCalendar');

// GET /api/leave/calendar?from=YYYY-MM-DD&to=YYYY-MM-DD&department=Name
//
// Leave that touches the date range, limited to what the signed-in person may see
// (see utils/leaveCalendar.js). Dates are returned as stored, not cut to the range, so the
// page can draw leave that starts before or ends after the visible days.
// `department` narrows the result to one department the person is allowed to see.
const getLeaveCalendar = async (req, res) => {
  const range = parseRange(req.query);
  if (range.error) return res.status(400).json({ error: range.error });

  try {
    const me = await pool.query(
      `SELECT ep.department FROM employee_profiles ep WHERE ep.user_id = $1`,
      [req.user.id]
    );
    const supervised = isSupervisorReady() ? await departmentsSupervisedBy(pool, req.user.id) : [];
    const scope = buildScope({
      role: req.user.role,
      ownDepartment: me.rows[0]?.department,
      supervised,
    });

    const allowed = visibleDepartments(scope); // null = every department
    const wanted = norm(req.query.department);
    if (wanted && allowed && !allowed.includes(wanted)) {
      return res.status(403).json({ error: 'You cannot view that department' });
    }

    // Only the departments the person may see are read from the database.
    const departments = wanted ? [wanted] : allowed;
    const values = [range.from, range.to];
    let deptFilter = '';
    if (departments) {
      if (departments.length === 0) {
        return res.json({ ...range, viewer: viewerInfo(scope), departments: [], entries: [] });
      }
      values.push(departments);
      deptFilter = ` AND LOWER(TRIM(ep.department)) = ANY($3::text[])`;
    }

    const result = await pool.query(
      `SELECT lr.id, lr.user_id, lr.leave_type, lr.status,
              TO_CHAR(lr.start_date, 'YYYY-MM-DD') AS start_date,
              TO_CHAR(lr.end_date, 'YYYY-MM-DD') AS end_date,
              TRIM(CONCAT(ep.first_name, ' ', ep.last_name)) AS name,
              TRIM(ep.department) AS department, u.avatar_url,
              ep.gender, ep.avatar_config
       FROM leave_requests lr
       JOIN users u ON u.id = lr.user_id AND u.is_active = true
       JOIN employee_profiles ep ON ep.user_id = u.id
       WHERE lr.status IN ('approved', 'pending', 'pending_supervisor')
         AND lr.start_date <= $2::date AND lr.end_date >= $1::date${notDeleted('lr')}${deptFilter}
       ORDER BY lr.start_date, name`,
      values
    );

    const entries = result.rows.map((row) => entryFor(scope, row)).filter(Boolean);

    // Departments for the filter drop-down: the ones this person can see.
    const deptList = await pool.query(
      `SELECT DISTINCT ON (LOWER(TRIM(ep.department))) TRIM(ep.department) AS department
       FROM employee_profiles ep
       JOIN users u ON u.id = ep.user_id AND u.is_active = true
       WHERE ep.department IS NOT NULL AND TRIM(ep.department) <> ''
       ORDER BY LOWER(TRIM(ep.department)), TRIM(ep.department)`
    );
    const shown = deptList.rows
      .map((r) => r.department)
      .filter((d) => !allowed || allowed.includes(norm(d)));

    // Holidays in the range, for everyone. If the holidays table is not there yet the
    // calendar still works, just without them.
    let holidays = [];
    try {
      const h = await pool.query(
        `SELECT TO_CHAR(holiday_date, 'YYYY-MM-DD') AS holiday_date, name, holiday_type, premium_pay
         FROM holidays WHERE holiday_date BETWEEN $1::date AND $2::date ORDER BY holiday_date`,
        [range.from, range.to]
      );
      holidays = h.rows;
    } catch (error) {
      console.error('Could not load holidays for the calendar:', error.message);
    }

    res.json({ ...range, viewer: viewerInfo(scope), departments: shown, entries, holidays });
  } catch (error) {
    console.error('Error in getLeaveCalendar:', error);
    res.status(500).json({ error: 'Could not load the leave calendar' });
  }
};

// What the page needs to know about the viewer: whether pending leave and leave types are
// shown to them at all (admins, and supervisors for the departments they supervise).
const viewerInfo = (scope) => ({
  role: scope.admin ? 'admin' : scope.supervised.size > 0 ? 'supervisor' : 'employee',
  sees_pending: scope.admin || scope.supervised.size > 0,
  can_filter_department: scope.admin || scope.supervised.size > 0,
});

module.exports = { getLeaveCalendar };
