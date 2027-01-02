-- Leave balance cycles are owned by HR, not by the calendar year.
-- leave_balance_settings holds the active cycle (2026 until management resets);
-- leave_requests.balance_year remembers which cycle paid for an approved with-pay leave.
--
-- Idempotent: runs on every server start.

CREATE TABLE IF NOT EXISTS leave_balance_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  active_year INTEGER NOT NULL,
  updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO leave_balance_settings (id, active_year)
VALUES (1, 2026)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS balance_year INTEGER;

-- Requests already charged under the old rule were charged to the year of their
-- start date; record it so refunds go back to the same cycle.
UPDATE leave_requests
SET balance_year = EXTRACT(YEAR FROM start_date)::int
WHERE balance_year IS NULL
  AND status = 'approved'
  AND leave_pay_type = 'with_pay'
  AND deleted_at IS NULL;
