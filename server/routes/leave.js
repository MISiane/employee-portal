const express = require('express');
const {
  getMyLeaveBalances,
  getUserLeaveBalances,
  updateLeaveBalances,
  getBalanceResetPreview,
  resetLeaveBalances,
  getLeaveBalanceAudit,
  getMyLeaveRequests,
  createLeaveRequest,
  getAllLeaveRequests,
  updateLeaveRequestStatus,
  editLeaveRequest,
  adminEditLeaveRequest,
  deleteLeaveRequest,
  restoreLeaveRequest
} = require('../controllers/leaveController');
const {
  getMySupervisorInfo,
  getSupervisorRequests,
  decideAsSupervisor,
  getSupervisorAssignments,
  setSupervisorDepartments
} = require('../controllers/supervisorController');
const { getLeaveCalendar } = require('../controllers/leaveCalendarController');
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// All routes require authentication
router.use(authMiddleware);

// ============ ADMIN ROUTES (put these FIRST) ============
router.put('/requests/:id/admin', adminEditLeaveRequest);  // Full admin edit
router.delete('/requests/:id', deleteLeaveRequest);  // Admin: hide a request
router.post('/requests/:id/restore', restoreLeaveRequest);  // Admin: bring it back
router.put('/requests/:id/status', updateLeaveRequestStatus);  // Approve/reject only
router.get('/all-requests', getAllLeaveRequests);
router.get('/balances/reset/preview', getBalanceResetPreview);  // Admin: preview a new cycle
router.post('/balances/reset', resetLeaveBalances);  // Admin: start a new cycle at 0
router.get('/balances/:userId/audit', getLeaveBalanceAudit);  // Admin: balance change history
router.get('/balances/:userId', getUserLeaveBalances);
router.put('/balances/:userId', updateLeaveBalances);
router.get('/supervisors', getSupervisorAssignments);  // Who supervises what
router.put('/supervisors/:userId', setSupervisorDepartments);  // Assign departments

// ============ CALENDAR (every signed-in role; the controller limits what each sees) ============
router.get('/calendar', getLeaveCalendar);

// ============ SUPERVISOR ROUTES ============
router.get('/supervisor/me', getMySupervisorInfo);
router.get('/supervisor/requests', getSupervisorRequests);
router.put('/requests/:id/supervisor', decideAsSupervisor);

// ============ EMPLOYEE ROUTES (put these LAST) ============
router.get('/balances', getMyLeaveBalances);
router.get('/requests', getMyLeaveRequests);
router.post('/requests', upload.single('medical_certificate'), createLeaveRequest);
router.put('/requests/:id', upload.single('medical_certificate'), editLeaveRequest);  // ← Employee edit

module.exports = router;