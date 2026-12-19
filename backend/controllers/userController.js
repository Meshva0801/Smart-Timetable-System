const User = require('../models/User');
const bcrypt = require('bcryptjs');
const ActivityLog = require('../models/ActivityLog');

exports.getUsers = async (req, res) => {
  try {
    const { role, search, isActive, semester, sortBy, sortOrder } = req.query;
    let query = {};
    if (role) query.role = role;
    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (semester !== undefined && semester !== '' && semester !== 'all') {
      if (semester === 'none') {
        query.semester = { $in: [null, undefined] };
      } else {
        query.semester = Number(semester);
      }
    }
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { enrollmentNo: { $regex: search, $options: 'i' } },
        { rollNo: { $regex: search, $options: 'i' } }
      ];
    }

    let sort = { createdAt: -1 };
    if (sortBy === 'enrollmentNo') {
      sort = { enrollmentNo: sortOrder === 'desc' ? -1 : 1 };
    }

    const users = await User.find(query)
      .populate('department', 'name code')
      .populate('course', 'name code')
      .sort(sort);

    res.json({ success: true, count: users.length, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).populate('department', 'name code').populate('course', 'name code');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const { name, email, role, department, phone, isActive } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, email, role, department, phone, isActive, rollNo: req.body.rollNo, semester: req.body.semester, division: req.body.division },
      { new: true, runValidators: true }
    ).populate('department', 'name code').populate('course', 'name code');

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.bulkCreateUsers = async (req, res) => {
  try {
    const { students, course, department } = req.body;
    
    if (!students || !Array.isArray(students) || students.length === 0) {
      return res.status(400).json({ success: false, message: 'No students data provided' });
    }

    const salt = await bcrypt.genSalt(12);
    const defaultPassword = await bcrypt.hash('student123', salt);

    const usersToInsert = students.map(s => ({
      enrollmentNo: s.enrollmentNo,
      rollNo: s.rollNo,
      semester: s.semester,
      division: s.division,
      name: s.name,
      email: s.email,
      phone: s.phone,
      password: defaultPassword,
      role: 'student',
      course,
      department,
      mustChangePassword: true
    }));

    // Use insertMany with ordered: false so valid ones are inserted even if some fail
    const result = await User.insertMany(usersToInsert, { ordered: false });
    res.status(201).json({ success: true, count: result.length, message: `${result.length} students added successfully` });
  } catch (error) {
    if (error.code === 11000) {
      // Partial failure due to duplicates
      const inserted = error.insertedDocs ? error.insertedDocs.length : 0;
      return res.status(201).json({ 
        success: true, 
        count: inserted, 
        message: `${inserted} students added. Some failed due to duplicate email or enrollment number.` 
      });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Admin changes password for any user (no current password required)
// @route   PUT /api/users/:id/change-password
// @access  Private/Admin
exports.adminChangePassword = async (req, res) => {
  try {
    const { newPassword, mustChangePassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password is required and must be at least 6 characters'
      });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Set new password (the pre-save hook in User model will hash it)
    user.password = newPassword;
    user.mustChangePassword = mustChangePassword !== false; // default true
    await user.save();

    // Log the admin action
    await ActivityLog.create({
      user: req.user._id,
      action: 'Admin Password Change',
      module: 'Users',
      details: `Admin changed password for user: ${user.name} (${user.email})`,
      ipAddress: req.ip || req.connection?.remoteAddress
    }).catch(() => {});

    res.json({
      success: true,
      message: `Password changed successfully for ${user.name}`
    });
  } catch (error) {
    console.error('Admin change password error:', error);
    res.status(500).json({ success: false, message: error.message || 'Failed to change password' });
  }
};
