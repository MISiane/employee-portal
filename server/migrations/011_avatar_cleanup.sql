-- Removes the gender / avatar_config columns left behind by the reverted Jonna
-- avatar PR (#74). The portal now uses deterministic boring-avatars seeded from
-- the employee id, so nothing reads or writes these columns.
-- Idempotent: runs on every server start; safe on fresh databases (no-op).
ALTER TABLE employee_profiles DROP COLUMN IF EXISTS gender;
ALTER TABLE employee_profiles DROP COLUMN IF EXISTS avatar_config;
