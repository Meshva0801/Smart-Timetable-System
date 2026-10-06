const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  generateTimetable,
  getTimetables,
  getTimetable,
  updateTimetable,
  deleteTimetable,
  publishTimetable,
  getFacultyTimetable
} = require('../controllers/timetableController');

router.route('/')
  .get(protect, getTimetables);

router.post('/generate', protect, authorize('admin'), generateTimetable);
router.post('/publish/:id', protect, authorize('admin'), publishTimetable);
router.get('/faculty/:facultyId', protect, getFacultyTimetable);

router.route('/:id')
  .get(protect, getTimetable)
  .put(protect, authorize('admin'), updateTimetable)
  .delete(protect, authorize('admin'), deleteTimetable);

module.exports = router;
