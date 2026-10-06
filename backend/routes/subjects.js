const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { getSubjects, getSubject, createSubject, updateSubject, deleteSubject } = require('../controllers/subjectController');

router.route('/')
  .get(protect, getSubjects)
  .post(protect, authorize('admin'), createSubject);

router.route('/:id')
  .get(protect, getSubject)
  .put(protect, authorize('admin'), updateSubject)
  .delete(protect, authorize('admin'), deleteSubject);

module.exports = router;
