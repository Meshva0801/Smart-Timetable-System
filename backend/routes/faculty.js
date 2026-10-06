const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { getFaculties, getFaculty, createFaculty, updateFaculty, deleteFaculty } = require('../controllers/facultyController');

router.route('/')
  .get(protect, getFaculties)
  .post(protect, authorize('admin'), createFaculty);

router.route('/:id')
  .get(protect, getFaculty)
  .put(protect, authorize('admin'), updateFaculty)
  .delete(protect, authorize('admin'), deleteFaculty);

module.exports = router;
