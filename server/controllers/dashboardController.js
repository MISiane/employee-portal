const pool = require('../config/database');
const { notDeleted } = require('../utils/schema');

// Everything here uses the hotel's calendar day (Asia/Manila), like the trivia.
const TODAY = `(now() AT TIME ZONE 'Asia/Manila')::date`;

// Numbers and lists the admin dashboard needs that no other endpoint gives:
//  - the real count of requests waiting for the admin (not capped by a page size)
//  - who is on approved leave today
//  - the latest leave activity (any status) for the activity feed
const getAdminSummary = async (req, res) => {
  try {
    const pendingSql = `
      SELECT COUNT(*)::int AS n, MIN(lr.created_at) AS oldest
      FROM leave_requests lr
      WHERE lr.status = 'pending'${notDeleted('lr')}`;

    const onLeaveSql = `
      SELECT lr.id, lr.user_id, lr.leave_type, lr.start_date, lr.end_date,
             ep.first_name, ep.last_name, ep.department, u.avatar_url
      FROM leave_requests lr
      JOIN users u ON u.id = lr.user_id AND u.is_active = true
      LEFT JOIN employee_profiles ep ON ep.user_id = u.id
      WHERE lr.status = 'approved'
        AND ${TODAY} BETWEEN lr.start_date AND lr.end_date${notDeleted('lr')}
      ORDER BY ep.first_name, ep.last_name`;

    const recentSql = `
      SELECT lr.id, lr.user_id, lr.leave_type, lr.status, lr.created_at, lr.updated_at,
             ep.first_name, ep.last_name
      FROM leave_requests lr
      LEFT JOIN employee_profiles ep ON ep.user_id = lr.user_id
      WHERE 1=1${notDeleted('lr')}
      ORDER BY GREATEST(lr.created_at, COALESCE(lr.updated_at, lr.created_at)) DESC
      LIMIT 8`;

    // Open "forgot password" requests. Empty (not an error) if the table is not there yet.
    const resetSql = `
      SELECT r.id, r.user_id, r.created_at, ep.first_name, ep.last_name, ep.employee_code, ep.department
      FROM password_reset_requests r
      LEFT JOIN employee_profiles ep ON ep.user_id = r.user_id
      WHERE r.status = 'pending'
      ORDER BY r.created_at ASC
      LIMIT 10`;

    const [pending, onLeave, recent, resets] = await Promise.all([
      pool.query(pendingSql),
      pool.query(onLeaveSql),
      pool.query(recentSql),
      pool.query(resetSql).catch(() => ({ rows: [] })),
    ]);

    const oldest = pending.rows[0].oldest;
    res.json({
      pendingApprovals: pending.rows[0].n,
      oldestPendingDays: oldest
        ? Math.max(0, Math.floor((Date.now() - new Date(oldest).getTime()) / 86400000))
        : 0,
      onLeaveToday: onLeave.rows,
      recentLeave: recent.rows,
      passwordRequests: resets.rows,
    });
  } catch (error) {
    console.error('Error building admin dashboard summary:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Birthdays and work anniversaries in the next 30 days (today included).
// next_date is the next time the month/day comes round; Feb 29 falls on Feb 28
// in years that have no leap day.
const getUpcomingCelebrations = async (req, res) => {
  try {
    const result = await pool.query(`
      WITH t AS (SELECT ${TODAY} AS today),
      src AS (
        SELECT u.id, u.avatar_url, ep.first_name, ep.last_name, ep.department, ep.position,
               ep.gender, ep.avatar_config,
               'birthday' AS kind, ep.date_of_birth AS d
        FROM users u JOIN employee_profiles ep ON ep.user_id = u.id
        WHERE u.is_active = true AND u.role = 'employee' AND ep.date_of_birth IS NOT NULL
        UNION ALL
        SELECT u.id, u.avatar_url, ep.first_name, ep.last_name, ep.department, ep.position,
               ep.gender, ep.avatar_config,
               'anniversary' AS kind, ep.hire_date AS d
        FROM users u JOIN employee_profiles ep ON ep.user_id = u.id
        WHERE u.is_active = true AND u.role = 'employee' AND ep.hire_date IS NOT NULL
      ),
      y AS (
        SELECT src.*, t.today,
               (EXTRACT(YEAR FROM t.today) - EXTRACT(YEAR FROM src.d))::int AS y0
        FROM src, t
      ),
      nxt AS (
        SELECT y.*,
               CASE WHEN (y.d + make_interval(years => y.y0))::date >= y.today
                    THEN (y.d + make_interval(years => y.y0))::date
                    ELSE (y.d + make_interval(years => y.y0 + 1))::date END AS next_date
        FROM y
      )
      SELECT id, avatar_url, first_name, last_name, department, position, kind,
             gender, avatar_config,
             next_date, (next_date - today)::int AS days_until,
             (EXTRACT(YEAR FROM next_date) - EXTRACT(YEAR FROM d))::int AS years
      FROM nxt
      WHERE (next_date - today) <= 30
        AND (kind = 'birthday' OR EXTRACT(YEAR FROM next_date) - EXTRACT(YEAR FROM d) >= 1)
      ORDER BY next_date, kind, first_name
      LIMIT 30`);
    res.json({ celebrations: result.rows });
  } catch (error) {
    console.error('Error fetching upcoming celebrations:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { getAdminSummary, getUpcomingCelebrations };
