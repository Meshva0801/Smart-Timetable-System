const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { getReportPreview, exportReport } = require('../controllers/reportController');

// All report routes require admin or faculty authorization
router.get('/preview', protect, authorize('admin', 'faculty'), getReportPreview);
router.get('/export', protect, authorize('admin', 'faculty'), exportReport);

module.exports = router;
