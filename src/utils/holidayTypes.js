// Holiday wording and usual premium pay, as in the company's holiday announcement.
export const HOLIDAY_TYPES = [
  { value: 'regular', label: 'Regular Holiday', premium: 100, badge: 'bg-rose-100 text-rose-700' },
  { value: 'special', label: 'Special Non-Working', premium: 30, badge: 'bg-sky-100 text-sky-700' },
  { value: 'special_working', label: 'Special Working', premium: 0, badge: 'bg-amber-100 text-amber-800' },
];

export const holidayType = (value) => HOLIDAY_TYPES.find((t) => t.value === value) || HOLIDAY_TYPES[0];

// Weekday of a plain "YYYY-MM-DD" date, for example "Wednesday".
export const weekdayName = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });

// "December 30, 2026"
export const longDate = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

export const premiumLabel = (h) => (h.premium_pay > 0 ? `${h.premium_pay}% premium pay` : 'No premium pay');
