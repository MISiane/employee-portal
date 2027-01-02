-- Optional per-employee beam avatar seed. When NULL, the avatar is derived from
-- employee-{id}; when set, it holds a shuffled token the employee chose.
-- Idempotent: runs on every server start; safe on fresh databases.
ALTER TABLE employee_profiles ADD COLUMN IF NOT EXISTS avatar_seed VARCHAR(64);
