const Faculty = require('../models/Faculty');
const User = require('../models/User');

exports.getFaculties = async (req, res) => {
  try {
    const { search, department, designation, isActive, user } = req.query;
    let query = {};
    if (department) query.department = department;
    if (designation) query.designation = designation;
    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (user) query.user = user;

    let faculties = await Faculty.find(query)
      .populate('user', 'name email phone avatar')
      .populate('department', 'name code')
      .sort({ employeeId: 1 });

    if (search) {
      faculties = faculties.filter(f =>
        f.user.name.toLowerCase().includes(search.toLowerCase()) ||
        f.employeeId.toLowerCase().includes(search.toLowerCase()) ||
        f.user.email.toLowerCase().includes(search.toLowerCase())
      );
    }

    res.json({ success: true, count: faculties.length, data: faculties });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getFaculty = async (req, res) => {
  try {
    const faculty = await Faculty.findById(req.params.id)
      .populate('user', 'name email phone avatar')
      .populate('department', 'name code');
    if (!faculty) return res.status(404).json({ success: false, message: 'Faculty not found' });
    res.json({ success: true, data: faculty });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createFaculty = async (req, res) => {
  try {
    const { name, email, password, phone, employeeId, department, designation, specialization, qualification, maxHoursPerDay } = req.body;

    // Create user account first
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        name,
        email,
        password: password || 'faculty123',
        role: 'faculty',
        department,
        phone,
        mustChangePassword: true
      });
    } else {
      // Update role to faculty if user exists
      user.role = 'faculty';
      user.department = department;
      await user.save({ validateBeforeSave: false });
    }

    const faculty = await Faculty.create({
      user: user._id,
      employeeId,
      department,
      designation,
      specialization,
      qualification,
      maxHoursPerDay
    });

    const populated = await Faculty.findById(faculty._id)
      .populate('user', 'name email phone')
      .populate('department', 'name code');

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    if (error.code === 11000) return res.status(400).json({ success: false, message: 'Employee ID or email already exists' });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateFaculty = async (req, res) => {
  try {
    const { name, phone, designation, specialization, qualification, department, maxHoursPerDay, availability, isActive } = req.body;

    const faculty = await Faculty.findById(req.params.id);
    if (!faculty) return res.status(404).json({ success: false, message: 'Faculty not found' });

    // Update user info
    if (name || phone) {
      await User.findByIdAndUpdate(faculty.user, { name, phone });
    }

    // Update faculty info
    const updateData = {};
    if (designation) updateData.designation = designation;
    if (specialization !== undefined) updateData.specialization = specialization;
    if (qualification !== undefined) updateData.qualification = qualification;
    if (department) updateData.department = department;
    if (maxHoursPerDay) updateData.maxHoursPerDay = maxHoursPerDay;
    if (availability) updateData.availability = availability;
    if (isActive !== undefined) updateData.isActive = isActive;

    const updated = await Faculty.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true })
      .populate('user', 'name email phone')
      .populate('department', 'name code');

    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteFaculty = async (req, res) => {
  try {
    const faculty = await Faculty.findByIdAndDelete(req.params.id);
    if (!faculty) return res.status(404).json({ success: false, message: 'Faculty not found' });
    res.json({ success: true, message: 'Faculty deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
