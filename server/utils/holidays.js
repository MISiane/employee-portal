// Checks for the holiday admin screen, free of database code so they can be tested alone.
const { isRealDate } = require('./leaveCalendar');

const TYPES = ['regular', 'special', 'special_working'];
// Usual premium pay (percent of daily rate) for each type; HR can override it.
const DEFAULT_PREMIUM = { regular: 100, special: 30, special_working: 0 };
const NAME_MAX = 100;

// Returns { value } with the cleaned fields, or { error } in plain words.
const validateHoliday = (body) => {
  const date = String(body?.holiday_date || '').slice(0, 10);
  const name = String(body?.name || '').trim().replace(/\s+/g, ' ');
  const type = body?.holiday_type || 'regular';

  if (!isRealDate(date)) return { error: 'Please choose a valid date.' };
  const year = Number(date.slice(0, 4));
  if (year < 2020 || year > 2100) return { error: 'That year is out of range.' };
  if (!name) return { error: 'Please enter the holiday name.' };
  if (name.length > NAME_MAX) return { error: `The name can be at most ${NAME_MAX} characters.` };
  if (!TYPES.includes(type)) return { error: 'Type must be regular, special non-working or special working.' };
  let premium = DEFAULT_PREMIUM[type];
  const raw = body?.premium_pay;
  if (raw !== undefined && raw !== null && String(raw).trim() !== '') {
    premium = Number(raw);
    if (!Number.isInteger(premium) || premium < 0 || premium > 300) {
      return { error: 'Premium pay must be a whole number from 0 to 300.' };
    }
  }
  return { value: { holiday_date: date, name, holiday_type: type, premium_pay: premium } };
};

module.exports = { validateHoliday, TYPES, NAME_MAX, DEFAULT_PREMIUM };
