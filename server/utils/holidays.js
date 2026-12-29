// Checks for the holiday admin screen, free of database code so they can be tested alone.
const { isRealDate } = require('./leaveCalendar');

const TYPES = ['regular', 'special'];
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
  if (!TYPES.includes(type)) return { error: 'Type must be regular or special.' };
  return { value: { holiday_date: date, name, holiday_type: type } };
};

module.exports = { validateHoliday, TYPES, NAME_MAX };
