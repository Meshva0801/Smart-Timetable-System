const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  generateTimetable,
  getTimetables,
  getTimetable,
  updateTimetable,
  updateTimetableSlot,
  deleteTimetable,
  publishTimetable,
  getFacultyTimetable,
  getStudentTimetable
} = require('../controllers/timetableController');

router.route('/')
  .get(protect, getTimetables);

router.post('/generate', protect, authorize('admin'), generateTimetable);
router.post('/publish/:id', protect, authorize('admin'), publishTimetable);
router.get('/faculty/:facultyId', protect, getFacultyTimetable);
router.get('/student', protect, getStudentTimetable);

router.put('/:id/slot', protect, authorize('admin'), updateTimetableSlot);

router.route('/:id')
  .get(protect, getTimetable)
  .put(protect, authorize('admin'), updateTimetable)
  .delete(protect, authorize('admin'), deleteTimetable);

module.exports = router;
