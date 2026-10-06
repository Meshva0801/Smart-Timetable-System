const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { getCourses, getCourse, createCourse, updateCourse, deleteCourse } = require('../controllers/courseController');

router.route('/')
  .get(protect, getCourses)
  .post(protect, authorize('admin'), createCourse);

router.route('/:id')
  .get(protect, getCourse)
  .put(protect, authorize('admin'), updateCourse)
  .delete(protect, authorize('admin'), deleteCourse);

module.exports = router;
