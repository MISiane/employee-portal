const express = require('express');
const router = express.Router();
const holidays = require('../controllers/holidayController');

// Everyone signed in can see the holidays; only admin (HR) changes them.
router.get('/', holidays.listHolidays);
router.post('/', holidays.isAdmin, holidays.createHoliday);
router.put('/:id', holidays.isAdmin, holidays.updateHoliday);
router.delete('/:id', holidays.isAdmin, holidays.deleteHoliday);

module.exports = router;
