-- Holiday details used in the company's holiday announcement: type wording and premium pay.
--
-- Idempotent. Everything inside the guard runs once, the first time this migration
-- sees a holidays table without the premium_pay column. That includes adding the
-- December 2026 holidays from the company announcement, so a holiday HR deletes
-- later does not come back at the next restart.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = current_schema() AND table_name = 'holidays'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = 'holidays' AND column_name = 'premium_pay'
  ) THEN
    ALTER TABLE holidays ADD COLUMN premium_pay SMALLINT NOT NULL DEFAULT 0;
    ALTER TABLE holidays ADD CONSTRAINT holidays_premium_check CHECK (premium_pay BETWEEN 0 AND 300);

    ALTER TABLE holidays DROP CONSTRAINT IF EXISTS holidays_type_check;
    ALTER TABLE holidays ADD CONSTRAINT holidays_type_check
      CHECK (holiday_type IN ('regular', 'special', 'special_working'));

    -- 'special' now reads as Special Non-Working. Existing rows get the usual premium.
    UPDATE holidays SET premium_pay = CASE holiday_type WHEN 'regular' THEN 100 WHEN 'special' THEN 30 ELSE 0 END;

    INSERT INTO holidays (holiday_date, name, holiday_type, premium_pay) VALUES
      ('2026-12-08', 'Feast of the Immaculate Conception of Mary', 'special', 30),
      ('2026-12-24', 'Christmas Eve', 'special', 30),
      ('2026-12-25', 'Christmas Day', 'regular', 100),
      ('2026-12-30', 'Rizal Day', 'regular', 100),
      ('2026-12-31', 'New Year''s Eve', 'special', 30)
    ON CONFLICT (holiday_date) DO NOTHING;
  END IF;
END
$$;
