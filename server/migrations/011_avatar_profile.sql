-- Avatar customization: optional gender (used only to pick default Jonna hairstyles)
-- and avatar_config (JSONB) storing the employee's chosen Jonna avatar options.
-- Idempotent: runs on every server start.
ALTER TABLE employee_profiles ADD COLUMN IF NOT EXISTS gender VARCHAR(20);
ALTER TABLE employee_profiles ADD COLUMN IF NOT EXISTS avatar_config JSONB;
