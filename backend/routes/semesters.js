const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { getSemesters, getSemester, createSemester, updateSemester, deleteSemester } = require('../controllers/semesterController');

router.route('/')
  .get(protect, getSemesters)
  .post(protect, authorize('admin'), createSemester);

router.route('/:id')
  .get(protect, getSemester)
  .put(protect, authorize('admin'), updateSemester)
  .delete(protect, authorize('admin'), deleteSemester);

module.exports = router;
