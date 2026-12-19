const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const FaceData = require('../models/FaceData');
const LoginHistory = require('../models/LoginHistory');
const ActivityLog = require('../models/ActivityLog');

// Generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
  try {
    const { name, email, password, role, phone, department } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'User already exists with this email' });
    }

    // Only admins can create admin accounts (check if requester is admin)
    let userRole = role || 'student';
    if (role === 'admin') {
      // Check if there are any admins yet (first admin is allowed)
      const adminCount = await User.countDocuments({ role: 'admin' });
      if (adminCount > 0) {
        // If admins exist, only an authenticated admin can create new admins
        // This is handled at the route level with middleware
        // For public registration, force to student/faculty
        if (!req.user || req.user.role !== 'admin') {
          userRole = 'student';
        }
      }
    }

    const user = await User.create({
      name,
      email,
      password,
      role: userRole,
      phone,
      department
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        hasFaceData: user.hasFaceData,
        hasFingerprintData: user.hasFingerprintData
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: error.message || 'Server error during registration' });
  }
};

// @desc    Login with email & password
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    const inputVal = (email || '').trim();
    if (!inputVal || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email/enrollment no. and password' });
    }

    const user = await User.findOne({
      $or: [
        { email: inputVal.toLowerCase() },
        { enrollmentNo: inputVal.toUpperCase() },
        { rollNo: inputVal.toUpperCase() }
      ]
    }).select('+password');

    if (!user) {
      await LoginHistory.create({
        user: null,
        loginMethod: 'password',
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        status: 'failed'
      }).catch(() => {});
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check role matches the login portal
    if (role && user.role !== role) {
      return res.status(403).json({
        success: false,
        message: `This account is registered as ${user.role}. Please use the ${user.role} login portal.`
      });
    }

    let isMatch = false;
    if (user.password && user.password.startsWith('$2')) {
      isMatch = await user.matchPassword(password);
    } else if (user.password) {
      // Fallback in case password in DB was unhashed
      isMatch = (user.password === password);
      if (isMatch) {
        user.password = password;
        await user.save();
      }
    }

    if (!isMatch) {
      await LoginHistory.create({
        user: user._id,
        loginMethod: 'password',
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        status: 'failed'
      }).catch(() => {});
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Account is deactivated. Contact administrator.' });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    // Log successful login
    await LoginHistory.create({
      user: user._id,
      loginMethod: 'password',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'success'
    }).catch(() => {});

    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        department: user.department,
        course: user.course,
        semester: user.semester,
        division: user.division,
        rollNo: user.rollNo,
        enrollmentNo: user.enrollmentNo,
        hasFaceData: user.hasFaceData,
        hasFingerprintData: user.hasFingerprintData,
        mustChangePassword: user.mustChangePassword
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server error during login' });
  }
};

// @desc    Register face data (requires password confirmation)
// @route   POST /api/auth/face-register
// @access  Private
exports.faceRegister = async (req, res) => {
  try {
    const { descriptors, faceImage, password } = req.body;

    if (!descriptors || !Array.isArray(descriptors) || descriptors.length === 0) {
      return res.status(400).json({ success: false, message: 'Face descriptors are required' });
    }

    // Password is required to register or change face data
    if (!password) {
      return res.status(400).json({ success: false, message: 'Password is required to register face data' });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Incorrect password' });
    }

    // Check if face data already exists
    const existingFace = await FaceData.findOne({ user: req.user._id });
    if (existingFace) {
      // Update existing face data
      existingFace.descriptors = descriptors;
      existingFace.faceImage = faceImage || '';
      existingFace.label = req.user.name;
      await existingFace.save();
    } else {
      // Create new face data
      await FaceData.create({
        user: req.user._id,
        descriptors,
        label: req.user.name,
        faceImage: faceImage || ''
      });
    }

    // Update user record
    user.hasFaceData = true;
    await user.save({ validateBeforeSave: false });

    res.json({ success: true, message: 'Face data registered successfully' });
  } catch (error) {
    console.error('Face register error:', error);
    res.status(500).json({ success: false, message: 'Failed to register face data' });
  }
};

// @desc    Login with face recognition
// @route   POST /api/auth/face-login
// @access  Public
exports.faceLogin = async (req, res) => {
  try {
    const { descriptor, role } = req.body;

    if (!descriptor || !Array.isArray(descriptor)) {
      return res.status(400).json({ success: false, message: 'Face descriptor is required' });
    }

    // Convert incoming descriptor to Float64Array once for faster math
    const inputDescriptor = new Float64Array(descriptor);

    // Get all face data for users with the specified role
    let query = {};
    if (role) {
      const usersWithRole = await User.find({ role, isActive: true }).select('_id').lean();
      const userIds = usersWithRole.map(u => u._id);
      query = { user: { $in: userIds } };
    }

    // Use .lean() and select only necessary fields to reduce memory usage
    const allFaceData = await FaceData.find(query)
      .select('user descriptors')
      .lean();

    if (allFaceData.length === 0) {
      return res.status(404).json({ success: false, message: 'No face data registered for this portal' });
    }

    // Find the best match by computing Euclidean distances
    let bestMatch = null;
    let bestDistance = Infinity;
    const THRESHOLD = 0.6; // face-api.js standard threshold
    const HIGH_CONFIDENCE_THRESHOLD = 0.35; // Early exit for very confident matches

    for (const faceRecord of allFaceData) {
      if (!faceRecord.user) continue;

      for (const storedDescriptor of faceRecord.descriptors) {
        const distance = fastEuclideanDistance(inputDescriptor, storedDescriptor);
        if (distance < bestDistance) {
          bestDistance = distance;
          bestMatch = faceRecord;

          // Early exit on high-confidence match — no need to check remaining descriptors
          if (bestDistance < HIGH_CONFIDENCE_THRESHOLD) break;
        }
      }

      // Also break outer loop on high-confidence match
      if (bestDistance < HIGH_CONFIDENCE_THRESHOLD) break;
    }

    if (!bestMatch || bestDistance > THRESHOLD) {
      await LoginHistory.create({
        user: null,
        loginMethod: 'face',
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        status: 'failed'
      }).catch(() => {});
      return res.status(401).json({
        success: false,
        message: 'Face not recognized. Please try again or use password login.',
        distance: bestDistance
      });
    }

    // Now populate the user data only for the best match
    const user = await User.findById(bestMatch.user)
      .select('+password name email role department isActive hasFingerprintData')
      .lean();

    if (!user || !user.isActive) {
      return res.status(403).json({ success: false, message: 'Account is deactivated or invalid' });
    }

    // Check role matches portal
    if (role && user.role !== role) {
      return res.status(403).json({
        success: false,
        message: `This face is registered as ${user.role}. Please use the correct login portal.`
      });
    }

    // Update last login and log successful face login in parallel
    await Promise.all([
      User.findByIdAndUpdate(user._id, { lastLogin: new Date() }),
      LoginHistory.create({
        user: user._id,
        loginMethod: 'face',
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        status: 'success'
      }).catch(() => {})
    ]);

    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        hasFaceData: true,
        hasFingerprintData: user.hasFingerprintData
      },
      confidence: (1 - bestDistance).toFixed(4)
    });
  } catch (error) {
    console.error('Face login error:', error);
    res.status(500).json({ success: false, message: 'Server error during face login' });
  }
};

// Optimized Euclidean distance using Float64Array for JIT-friendly typed array math
function fastEuclideanDistance(arr1, arr2) {
  // arr1 is already a Float64Array; arr2 may be a plain array from DB
  const len = arr1.length;
  if (!arr2 || arr2.length !== len) return Infinity;
  let sum = 0;
  for (let i = 0; i < len; i++) {
    const diff = arr1[i] - arr2[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('department', 'name code')
      .populate('course', 'name code');
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Update profile
// @route   PUT /api/auth/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const { name, phone, avatar } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, phone, avatar },
      { new: true, runValidators: true }
    );
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
};

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    user.mustChangePassword = false;
    await user.save();

    // Log the password change activity
    await ActivityLog.create({
      user: req.user._id,
      action: 'Changed Password',
      module: 'Auth',
      details: 'Password updated successfully',
      ipAddress: req.ip || req.connection.remoteAddress
    });

    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to change password' });
  }
};

// @desc    Get all face data (for face login matching on client)
// @route   GET /api/auth/face-data
// @access  Public (descriptors needed for client-side matching)
exports.getAllFaceData = async (req, res) => {
  try {
    const { role } = req.query;
    let query = {};

    if (role) {
      const usersWithRole = await User.find({ role, isActive: true }).select('_id');
      query = { user: { $in: usersWithRole.map(u => u._id) } };
    }

    const faceData = await FaceData.find(query)
      .populate('user', 'name email role')
      .select('user descriptors label');

    res.json({ success: true, data: faceData });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch face data' });
  }
};
