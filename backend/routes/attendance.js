const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getStudentsForSubject,
  saveAttendance,
  getAttendance,
  getAttendanceById,
  deleteAttendance,
  getAttendanceSummary,
  getMyAttendance
} = require('../controllers/attendanceController');

// Student attendance route (students, faculty, admin)
router.route('/my-attendance')
  .get(protect, authorize('student', 'faculty', 'admin'), getMyAttendance);

// Faculty / admin routes
router.route('/students')
  .get(protect, authorize('faculty', 'admin'), getStudentsForSubject);

router.route('/summary')
  .get(protect, authorize('faculty', 'admin'), getAttendanceSummary);

router.route('/')
  .get(protect, authorize('faculty', 'admin'), getAttendance)
  .post(protect, authorize('faculty', 'admin'), saveAttendance);

router.route('/:id')
  .get(protect, authorize('faculty', 'admin'), getAttendanceById)
  .delete(protect, authorize('faculty', 'admin'), deleteAttendance);

module.exports = router;
