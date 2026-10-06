const Timetable = require('../models/Timetable');
const TimetableEngine = require('../services/timetableEngine');

// @desc    Generate timetable
// @route   POST /api/timetable/generate
exports.generateTimetable = async (req, res) => {
  try {
    const { semesterId, courseId, departmentId, academicYear, workingDays, periodsPerDay } = req.body;

    if (!semesterId || !courseId || !departmentId || !academicYear) {
      return res.status(400).json({
        success: false,
        message: 'Semester, course, department, and academic year are required'
      });
    }

    const engine = new TimetableEngine();
    const result = await engine.generate({
      semesterId,
      courseId,
      departmentId,
      workingDays,
      periodsPerDay
    });

    // Save timetable to database
    const timetable = await Timetable.create({
      semester: semesterId,
      course: courseId,
      department: departmentId,
      academicYear,
      schedule: result.schedule,
      status: 'draft',
      generatedBy: req.user._id,
      conflicts: result.conflicts,
      periodsPerDay: periodsPerDay || 8,
      workingDays: workingDays || ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
    });

    const populated = await Timetable.findById(timetable._id)
      .populate('semester', 'number year')
      .populate('course', 'name code')
      .populate('department', 'name code')
      .populate('generatedBy', 'name');

    res.status(201).json({
      success: true,
      data: populated,
      stats: result.stats
    });
  } catch (error) {
    console.error('Generate timetable error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all timetables
exports.getTimetables = async (req, res) => {
  try {
    const { semester, course, department, status, academicYear } = req.query;
    let query = {};
    if (semester) query.semester = semester;
    if (course) query.course = course;
    if (department) query.department = department;
    if (status) query.status = status;
    if (academicYear) query.academicYear = academicYear;

    const timetables = await Timetable.find(query)
      .populate('semester', 'number year')
      .populate('course', 'name code')
      .populate('department', 'name code')
      .populate('generatedBy', 'name')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: timetables.length, data: timetables });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single timetable (fully populated)
exports.getTimetable = async (req, res) => {
  try {
    const timetable = await Timetable.findById(req.params.id)
      .populate('semester', 'number year')
      .populate('course', 'name code')
      .populate('department', 'name code')
      .populate('generatedBy', 'name')
      .populate({
        path: 'schedule.slots.subject',
        select: 'name code type'
      })
      .populate({
        path: 'schedule.slots.faculty',
        populate: { path: 'user', select: 'name' }
      })
      .populate({
        path: 'schedule.slots.room',
        select: 'name building capacity'
      });

    if (!timetable) return res.status(404).json({ success: false, message: 'Timetable not found' });
    res.json({ success: true, data: timetable });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update timetable (manual adjustments)
exports.updateTimetable = async (req, res) => {
  try {
    const timetable = await Timetable.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )
      .populate('semester', 'number year')
      .populate('course', 'name code')
      .populate('department', 'name code');

    if (!timetable) return res.status(404).json({ success: false, message: 'Timetable not found' });
    res.json({ success: true, data: timetable });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete timetable
exports.deleteTimetable = async (req, res) => {
  try {
    const timetable = await Timetable.findByIdAndDelete(req.params.id);
    if (!timetable) return res.status(404).json({ success: false, message: 'Timetable not found' });
    res.json({ success: true, message: 'Timetable deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Publish timetable
exports.publishTimetable = async (req, res) => {
  try {
    const timetable = await Timetable.findByIdAndUpdate(
      req.params.id,
      { status: 'published' },
      { new: true }
    );
    if (!timetable) return res.status(404).json({ success: false, message: 'Timetable not found' });
    res.json({ success: true, data: timetable, message: 'Timetable published successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get faculty timetable
exports.getFacultyTimetable = async (req, res) => {
  try {
    const facultyId = req.params.facultyId;
    const timetables = await Timetable.find({
      status: 'published',
      'schedule.slots.faculty': facultyId
    })
      .populate('semester', 'number year')
      .populate('course', 'name code')
      .populate('department', 'name code')
      .populate({
        path: 'schedule.slots.subject',
        select: 'name code type'
      })
      .populate({
        path: 'schedule.slots.room',
        select: 'name building'
      });

    res.json({ success: true, data: timetables });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
