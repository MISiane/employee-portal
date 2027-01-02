-- History of every change to leave_balances: manual HR edits, cycle resets,
-- approval deductions and refunds. Idempotent: runs on every server start.

CREATE TABLE IF NOT EXISTS leave_balance_audit (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  year INTEGER NOT NULL,
  changed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  source TEXT NOT NULL,
  old_vacation_leave NUMERIC,
  old_sick_leave NUMERIC,
  old_emergency_leave NUMERIC,
  old_special_leave NUMERIC,
  new_vacation_leave NUMERIC,
  new_sick_leave NUMERIC,
  new_emergency_leave NUMERIC,
  new_special_leave NUMERIC,
  changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_leave_balance_audit_user_year
  ON leave_balance_audit (user_id, year, changed_at DESC);
