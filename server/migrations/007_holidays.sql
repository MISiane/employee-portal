-- Holidays shown on the leave calendar. HR adds, edits and removes them in the portal.
--
-- Idempotent: safe to run on every start. The fixed-date Philippine holidays for 2027
-- are added only when the table is first created, so a holiday HR deletes later does
-- not come back at the next restart. Holidays that move from year to year (Holy Week,
-- Eid and the Monday holidays) are left for HR to enter once the official list is out.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = current_schema() AND table_name = 'holidays'
  ) THEN
    CREATE TABLE holidays (
      id SERIAL PRIMARY KEY,
      holiday_date DATE NOT NULL UNIQUE,
      name VARCHAR(100) NOT NULL,
      holiday_type VARCHAR(20) NOT NULL DEFAULT 'regular',
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT holidays_type_check CHECK (holiday_type IN ('regular', 'special'))
    );

    INSERT INTO holidays (holiday_date, name, holiday_type) VALUES
      ('2027-01-01', 'New Year''s Day', 'regular'),
      ('2027-04-09', 'Araw ng Kagitingan', 'regular'),
      ('2027-05-01', 'Labor Day', 'regular'),
      ('2027-06-12', 'Independence Day', 'regular'),
      ('2027-11-30', 'Bonifacio Day', 'regular'),
      ('2027-12-25', 'Christmas Day', 'regular'),
      ('2027-12-30', 'Rizal Day', 'regular');
  END IF;
END
$$;
