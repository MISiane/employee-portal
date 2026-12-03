const express = require('express');
const router = express.Router();
const dashboard = require('../controllers/dashboardController');

const isAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Admin only.' });
  }
  next();
};

router.get('/admin-summary', isAdmin, dashboard.getAdminSummary);
router.get('/celebrations', isAdmin, dashboard.getUpcomingCelebrations);

module.exports = router;
