const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { getUsers, getUser, updateUser, deleteUser, bulkCreateUsers, adminChangePassword } = require('../controllers/userController');

router.route('/')
  .get(protect, authorize('admin'), getUsers);

router.route('/bulk')
  .post(protect, authorize('admin'), bulkCreateUsers);

router.route('/:id/change-password')
  .put(protect, authorize('admin'), adminChangePassword);

router.route('/:id')
  .get(protect, authorize('admin'), getUser)
  .put(protect, authorize('admin'), updateUser)
  .delete(protect, authorize('admin'), deleteUser);

module.exports = router;
