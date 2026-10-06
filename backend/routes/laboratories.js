const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { getLaboratories, getLaboratory, createLaboratory, updateLaboratory, deleteLaboratory } = require('../controllers/laboratoryController');

router.route('/')
  .get(protect, getLaboratories)
  .post(protect, authorize('admin'), createLaboratory);

router.route('/:id')
  .get(protect, getLaboratory)
  .put(protect, authorize('admin'), updateLaboratory)
  .delete(protect, authorize('admin'), deleteLaboratory);

module.exports = router;
