const pool = require('../config/database');

const GENERIC_OK = {
  ok: true,
  message:
    'Request received. If this email belongs to an active account, the Admin office has been notified and will contact you with a new temporary password.',
};

// Public: "Forgot password?" on the login page.
// Always answers the same way, so it cannot be used to find out which emails exist.
const requestReset = async (req, res) => {
  const rawEmail = req.body && req.body.email;
  const rawNote = req.body && req.body.note;
  if (typeof rawEmail !== 'string' || !rawEmail.trim()) {
    return res.status(400).json({ error: 'Please enter your email address.' });
  }
  const email = rawEmail.trim().toLowerCase().slice(0, 254);
  const note = typeof rawNote === 'string' && rawNote.trim() ? rawNote.trim().slice(0, 300) : null;

  try {
    const user = await pool.query(
      `SELECT id FROM users WHERE email = $1 AND is_active = true AND role = 'employee'`,
      [email]
    );
    if (user.rows[0]) {
      await pool.query(
        `INSERT INTO password_reset_requests (user_id, email, note)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id) WHERE status = 'pending' DO NOTHING`,
        [user.rows[0].id, email, note]
      );
    }
  } catch (error) {
    // Do not reveal anything to the visitor; the Admin office can still be reached directly
    console.error('Password reset request error:', error);
  }
  res.json(GENERIC_OK);
};

// Admin: open requests, oldest first
const listPending = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.id, r.user_id, r.email, r.note, r.created_at,
              ep.first_name, ep.last_name, ep.employee_code, ep.department
       FROM password_reset_requests r
       LEFT JOIN employee_profiles ep ON ep.user_id = r.user_id
       WHERE r.status = 'pending'
       ORDER BY r.created_at ASC`
    );
    res.json({ requests: result.rows });
  } catch (error) {
    console.error('Error listing password reset requests:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Admin: close a request without resetting (for example, the person found their password)
const dismiss = async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE password_reset_requests
       SET status = 'dismissed', handled_at = CURRENT_TIMESTAMP, handled_by = $2
       WHERE id = $1 AND status = 'pending'
       RETURNING id`,
      [req.params.id, req.user.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Request not found' });
    res.json({ success: true });
  } catch (error) {
    console.error('Error dismissing password reset request:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Called after an admin resets someone's password: their open request is done.
// Never throws, so a missing table cannot break the reset itself.
const markDone = async (userId, adminId) => {
  try {
    await pool.query(
      `UPDATE password_reset_requests
       SET status = 'done', handled_at = CURRENT_TIMESTAMP, handled_by = $2
       WHERE user_id = $1 AND status = 'pending'`,
      [userId, adminId]
    );
  } catch (error) {
    console.error('Could not close password reset request:', error.message);
  }
};

module.exports = { requestReset, listPending, dismiss, markDone };
