// Date helpers for the leave calendar. Every date is a plain "YYYY-MM-DD" string and all
// arithmetic is done in UTC, so a computer's time zone can never shift a day.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n) => String(n).padStart(2, '0');

const toDate = (s) => new Date(`${s}T00:00:00Z`);
const fmt = (d) => d.toISOString().slice(0, 10);

export const addDays = (s, n) => fmt(new Date(toDate(s).getTime() + n * 864e5));
export const weekday = (s) => toDate(s).getUTCDay(); // 0 = Sunday

// Today in the hotel's time zone, wherever the browser is.
export const todayManila = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });

export const monthStart = (ym) => `${ym}-01`;
export const monthEnd = (ym) => {
  const [y, m] = ym.split('-').map(Number);
  return `${ym}-${pad(new Date(Date.UTC(y, m, 0)).getUTCDate())}`;
};
export const addMonths = (ym, n) => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
};
export const monthLabel = (ym) => {
  const [y, m] = ym.split('-').map(Number);
  const long = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' });
  return `${long} ${y}`;
};

// The whole weeks (Sunday to Saturday) that cover from..to.
export const gridRange = (from, to) => ({
  start: addDays(from, -weekday(from)),
  end: addDays(to, 6 - weekday(to)),
});

export const eachDay = (start, end) => {
  const days = [];
  for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);
  return days;
};

export const dayNumber = (s) => Number(s.slice(8));
export const shortDate = (s) => `${MONTHS[Number(s.slice(5, 7)) - 1]} ${Number(s.slice(8))}`;

// "Jan 5" / "Jan 4 – 6" / "Dec 30 – Jan 2"
export const spanLabel = (start, end) => {
  if (start === end) return shortDate(start);
  if (start.slice(0, 7) === end.slice(0, 7)) return `${shortDate(start)} – ${Number(end.slice(8))}`;
  return `${shortDate(start)} – ${shortDate(end)}`;
};

// "Tuesday, Jan 5"
export const dayHeading = (s) => {
  const name = toDate(s).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  return `${name}, ${shortDate(s)}`;
};

export const entriesOn = (entries, day) =>
  entries
    .filter((e) => e.start_date <= day && e.end_date >= day)
    // approved first, then pending, then by name
    .sort((a, b) => (a.status === b.status ? a.name.localeCompare(b.name) : a.status === 'approved' ? -1 : 1));

// { 'YYYY-MM-DD': { name, holiday_type } } from the calendar's holiday list
export const holidayMap = (holidays = []) =>
  Object.fromEntries(holidays.map((h) => [h.holiday_date, h]));
