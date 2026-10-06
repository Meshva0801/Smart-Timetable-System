const Semester = require('../models/Semester');

exports.getSemesters = async (req, res) => {
  try {
    const { course, year, isActive } = req.query;
    let query = {};
    if (course) query.course = course;
    if (year) query.year = year;
    if (isActive !== undefined) query.isActive = isActive === 'true';

    const semesters = await Semester.find(query).populate('course', 'name code').sort({ number: 1 });
    res.json({ success: true, count: semesters.length, data: semesters });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getSemester = async (req, res) => {
  try {
    const semester = await Semester.findById(req.params.id).populate('course', 'name code');
    if (!semester) return res.status(404).json({ success: false, message: 'Semester not found' });
    res.json({ success: true, data: semester });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createSemester = async (req, res) => {
  try {
    const semester = await Semester.create(req.body);
    const populated = await Semester.findById(semester._id).populate('course', 'name code');
    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    if (error.code === 11000) return res.status(400).json({ success: false, message: 'Semester already exists for this course and year' });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateSemester = async (req, res) => {
  try {
    const semester = await Semester.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
      .populate('course', 'name code');
    if (!semester) return res.status(404).json({ success: false, message: 'Semester not found' });
    res.json({ success: true, data: semester });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteSemester = async (req, res) => {
  try {
    const semester = await Semester.findByIdAndDelete(req.params.id);
    if (!semester) return res.status(404).json({ success: false, message: 'Semester not found' });
    res.json({ success: true, message: 'Semester deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
