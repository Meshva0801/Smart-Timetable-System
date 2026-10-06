const express = require('express');
const router = express.Router();
const {
  register,
  login,
  faceRegister,
  faceLogin,
  getMe,
  updateProfile,
  changePassword,
  getAllFaceData
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

// Public routes
router.post('/register', register);
router.post('/login', login);
router.post('/face-login', faceLogin);
router.get('/face-data', getAllFaceData);

// Protected routes
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/change-password', protect, changePassword);
router.post('/face-register', protect, faceRegister);

module.exports = router;
