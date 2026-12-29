const pool = require('../config/database');
const { validateHoliday } = require('../utils/holidays');
const { isRealDate } = require('../utils/leaveCalendar');

const COLUMNS = `id, TO_CHAR(holiday_date, 'YYYY-MM-DD') AS holiday_date, name, holiday_type, premium_pay`;

const isAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied. Admin only.' });
  next();
};

// GET /api/holidays?year=2027  (or ?from=&to=)  - everyone signed in
const listHolidays = async (req, res) => {
  try {
    const { year, from, to } = req.query;
    let start;
    let end;
    if (from || to) {
      if (!isRealDate(from) || !isRealDate(to)) {
        return res.status(400).json({ error: 'from and to must be dates like 2027-01-31' });
      }
      start = from;
      end = to;
    } else {
      const y = /^\d{4}$/.test(year || '') ? year : new Date().getFullYear();
      start = `${y}-01-01`;
      end = `${y}-12-31`;
    }
    const result = await pool.query(
      `SELECT ${COLUMNS} FROM holidays
       WHERE holiday_date BETWEEN $1::date AND $2::date ORDER BY holiday_date`,
      [start, end]
    );
    res.json({ holidays: result.rows });
  } catch (error) {
    console.error('Error listing holidays:', error);
    res.status(500).json({ error: 'Could not load the holidays' });
  }
};

const isDuplicate = (error) => error && error.code === '23505';

// POST /api/holidays  { holiday_date, name, holiday_type }  - admin
const createHoliday = async (req, res) => {
  const checked = validateHoliday(req.body);
  if (checked.error) return res.status(400).json({ error: checked.error });
  const { holiday_date, name, holiday_type, premium_pay } = checked.value;
  try {
    const result = await pool.query(
      `INSERT INTO holidays (holiday_date, name, holiday_type, premium_pay, created_by)
       VALUES ($1, $2, $3, $4, $5) RETURNING ${COLUMNS}`,
      [holiday_date, name, holiday_type, premium_pay, req.user.id]
    );
    res.status(201).json({ holiday: result.rows[0] });
  } catch (error) {
    if (isDuplicate(error)) {
      return res.status(409).json({ error: 'There is already a holiday on that date. Edit it instead.' });
    }
    console.error('Error creating holiday:', error);
    res.status(500).json({ error: 'Could not save the holiday' });
  }
};

// PUT /api/holidays/:id  - admin
const updateHoliday = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid holiday' });
  const checked = validateHoliday(req.body);
  if (checked.error) return res.status(400).json({ error: checked.error });
  const { holiday_date, name, holiday_type, premium_pay } = checked.value;
  try {
    const result = await pool.query(
      `UPDATE holidays SET holiday_date = $1, name = $2, holiday_type = $3, premium_pay = $4, updated_at = CURRENT_TIMESTAMP
       WHERE id = $5 RETURNING ${COLUMNS}`,
      [holiday_date, name, holiday_type, premium_pay, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Holiday not found' });
    res.json({ holiday: result.rows[0] });
  } catch (error) {
    if (isDuplicate(error)) {
      return res.status(409).json({ error: 'There is already a holiday on that date.' });
    }
    console.error('Error updating holiday:', error);
    res.status(500).json({ error: 'Could not save the holiday' });
  }
};

// DELETE /api/holidays/:id  - admin
const deleteHoliday = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid holiday' });
  try {
    const result = await pool.query(`DELETE FROM holidays WHERE id = $1 RETURNING id`, [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Holiday not found' });
    res.json({ message: 'Holiday removed' });
  } catch (error) {
    console.error('Error deleting holiday:', error);
    res.status(500).json({ error: 'Could not remove the holiday' });
  }
};

module.exports = { isAdmin, listHolidays, createHoliday, updateHoliday, deleteHoliday };
