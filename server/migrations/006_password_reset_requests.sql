-- Employees who cannot sign in can ask the Admin office for a new temporary password.
-- The Admin office sees pending requests on its dashboard and resets the password from
-- the Employees page, which marks the request done.
CREATE TABLE IF NOT EXISTS password_reset_requests (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  note VARCHAR(300),
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'done', 'dismissed')),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  handled_at TIMESTAMP,
  handled_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);

-- At most one open request per person, so repeated clicks do not pile up
CREATE UNIQUE INDEX IF NOT EXISTS password_reset_one_pending_per_user
  ON password_reset_requests (user_id) WHERE status = 'pending';
