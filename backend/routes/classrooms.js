const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { getClassrooms, getClassroom, createClassroom, updateClassroom, deleteClassroom } = require('../controllers/classroomController');

router.route('/')
  .get(protect, getClassrooms)
  .post(protect, authorize('admin'), createClassroom);

router.route('/:id')
  .get(protect, getClassroom)
  .put(protect, authorize('admin'), updateClassroom)
  .delete(protect, authorize('admin'), deleteClassroom);

module.exports = router;
