import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDaysIcon } from '@heroicons/react/24/outline';
import { getHolidaysBetween } from '../../api/holidays';
import { todayManila, addDays } from '../LeaveCalendar/dates';
import { holidayType, weekdayName, longDate, premiumLabel } from '../../utils/holidayTypes';

const daysUntil = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);

// Dashboard card: shows today's holiday if there is one, otherwise the next holiday
// in the coming two months, with a shortcut to the leave calendar.
// It hides itself if the holidays can't load (for example, before the server update is live).
const HolidayStrip = () => {
  const [holidays, setHolidays] = useState(null);
  const today = todayManila();

  useEffect(() => {
    let alive = true;
    getHolidaysBetween(today, addDays(today, 60))
      .then((res) => alive && setHolidays(res.holidays || []))
      .catch(() => alive && setHolidays(null));
    return () => { alive = false; };
  }, [today]);

  if (!holidays) return null;

  const todays = holidays.find((h) => h.holiday_date === today);
  const next = holidays.find((h) => h.holiday_date > today);
  const calendarButton = (
    <Link
      to="/leave-calendar"
      className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-xl border border-[#e6cce6] bg-white px-3 py-1.5 text-sm font-medium text-[#800080] hover:bg-[#f5e6f7]"
    >
      <CalendarDaysIcon className="h-4 w-4" /> Leave calendar
    </Link>
  );

  if (todays) {
    const type = holidayType(todays.holiday_type);
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-rose-600">Today is a holiday</p>
          <p className="mt-0.5 text-lg font-bold text-gray-900">{todays.name}</p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-gray-700">
            <span>{weekdayName(todays.holiday_date)}, {longDate(todays.holiday_date)}</span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${type.badge}`}>{type.label}</span>
            <span className="text-xs font-semibold text-gray-700">{premiumLabel(todays)}</span>
          </p>
        </div>
        {calendarButton}
      </div>
    );
  }

  const gap = next ? daysUntil(today, next.holiday_date) : 0;
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[#e6cce6] bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm font-bold text-gray-900">
          {next ? (
            <>
              Next holiday: {next.name}
              <span className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                {gap === 1 ? 'Tomorrow' : `In ${gap} days`}
              </span>
            </>
          ) : 'No holidays coming up'}
        </p>
        <p className="truncate text-xs text-gray-600">
          {next
            ? `${weekdayName(next.holiday_date)}, ${longDate(next.holiday_date)} · ${holidayType(next.holiday_type).label} · ${premiumLabel(next)}`
            : 'See who is off on the leave calendar.'}
        </p>
      </div>
      {calendarButton}
    </div>
  );
};

export default HolidayStrip;
