const express = require('express');
const { login, register, getCurrentUser, changePassword } = require('../controllers/authController');
const authMiddleware = require('../middleware/auth');
const passwordRequests = require('../controllers/passwordRequestController');
const { resetRequestLimiters } = require('../middleware/loginLimiters');
const router = express.Router();

router.post('/login', login);
router.post('/register', authMiddleware, register);
router.get('/me', authMiddleware, getCurrentUser);
router.post('/change-password', authMiddleware, changePassword);

// "Forgot password?": public request, and the Admin office's list of open requests
const isAdmin = (req, res, next) =>
  req.user.role === 'admin' ? next() : res.status(403).json({ error: 'Access denied. Admin only.' });
router.post('/forgot-password', ...resetRequestLimiters, passwordRequests.requestReset);
router.get('/password-requests', authMiddleware, isAdmin, passwordRequests.listPending);
router.post('/password-requests/:id/dismiss', authMiddleware, isAdmin, passwordRequests.dismiss);

module.exports = router;