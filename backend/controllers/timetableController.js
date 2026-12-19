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

// @desc    Update single timetable slot manually (add/remove/modify subject)
// @route   PUT /api/timetable/:id/slot
// @access  Private (Admin)
exports.updateTimetableSlot = async (req, res) => {
  try {
    const { id } = req.params;
    const { day, period, action = 'assign', subject, faculty, room, roomModel, type } = req.body;

    if (!day || period === undefined || period === null) {
      return res.status(400).json({ success: false, message: 'Day and period number are required' });
    }

    const timetable = await Timetable.findById(id);
    if (!timetable) {
      return res.status(404).json({ success: false, message: 'Timetable not found' });
    }

    const normDay = day.toLowerCase();
    let daySchedule = timetable.schedule.find(s => s.day.toLowerCase() === normDay);
    if (!daySchedule) {
      daySchedule = { day: normDay, slots: [] };
      timetable.schedule.push(daySchedule);
    }

    let slot = daySchedule.slots.find(s => s.period === Number(period));
    if (!slot) {
      slot = { period: Number(period), type: 'free' };
      daySchedule.slots.push(slot);
    }

    if (action === 'clear' || action === 'remove') {
      slot.subject = null;
      slot.faculty = null;
      slot.room = null;
      slot.type = 'free';
    } else if (action === 'break') {
      slot.subject = null;
      slot.faculty = null;
      slot.room = null;
      slot.type = 'break';
    } else {
      // Assign or update subject
      if (!subject) {
        return res.status(400).json({ success: false, message: 'Subject is required to assign this slot' });
      }
      slot.subject = subject;
      slot.faculty = faculty || null;
      slot.room = room || null;
      slot.roomModel = roomModel || 'Classroom';
      slot.type = type || 'theory';
    }

    timetable.markModified('schedule');
    await timetable.save();

    // Re-fetch populated timetable
    const populated = await Timetable.findById(id)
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

    const displayDay = day.charAt(0).toUpperCase() + day.slice(1);
    res.json({
      success: true,
      message: action === 'clear' || action === 'remove'
        ? `Subject removed from ${displayDay} Period ${period}`
        : action === 'break'
        ? `${displayDay} Period ${period} set as break`
        : `Slot updated for ${displayDay} Period ${period}`,
      data: populated
    });
  } catch (error) {
    console.error('Update timetable slot error:', error);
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

// @desc    Get timetable for the logged-in student (or query by course/semester)
// @route   GET /api/timetable/student
// @access  Private (Student, Faculty, Admin)
exports.getStudentTimetable = async (req, res) => {
  try {
    const { semesterId } = req.query;
    const student = req.user;

    let query = {
      status: 'published'
    };

    if (semesterId) {
      query.semester = semesterId;
    } else if (student.course) {
      query.course = student.course;

      // Find semester document for student's semester number
      if (student.semester) {
        const Semester = require('../models/Semester');
        const semDoc = await Semester.findOne({
          course: student.course,
          number: student.semester
        });
        if (semDoc) {
          query.semester = semDoc._id;
        }
      }
    }

    let timetable = await Timetable.findOne(query)
      .populate('semester', 'number year')
      .populate('course', 'name code')
      .populate('department', 'name code')
      .populate({
        path: 'schedule.slots.subject',
        select: 'name code type'
      })
      .populate({
        path: 'schedule.slots.faculty',
        populate: { path: 'user', select: 'name email' }
      })
      .populate({
        path: 'schedule.slots.room',
        select: 'name building capacity'
      });

    // Fallback: If not found for exact semester, find any published timetable for their course
    if (!timetable && student.course) {
      timetable = await Timetable.findOne({ course: student.course, status: 'published' })
        .populate('semester', 'number year')
        .populate('course', 'name code')
        .populate('department', 'name code')
        .populate({
          path: 'schedule.slots.subject',
          select: 'name code type'
        })
        .populate({
          path: 'schedule.slots.faculty',
          populate: { path: 'user', select: 'name email' }
        })
        .populate({
          path: 'schedule.slots.room',
          select: 'name building capacity'
        });
    }

    // Also get all published timetables for this course so student can switch semesters if desired
    const availableTimetables = student.course
      ? await Timetable.find({ course: student.course, status: 'published' })
          .populate('semester', 'number year')
          .select('_id semester academicYear')
      : [];

    res.json({
      success: true,
      data: timetable,
      availableTimetables
    });
  } catch (error) {
    console.error('Get student timetable error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
