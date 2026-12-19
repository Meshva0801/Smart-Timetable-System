const Attendance = require('../models/Attendance');
const User = require('../models/User');
const Subject = require('../models/Subject');
const Faculty = require('../models/Faculty');
const Semester = require('../models/Semester');

// @desc    Get students for a specific subject (by course, semester, division)
// @route   GET /api/attendance/students
// @access  Private (Faculty)
exports.getStudentsForSubject = async (req, res) => {
  try {
    const { subjectId, division } = req.query;

    if (!subjectId) {
      return res.status(400).json({ success: false, message: 'Subject ID is required' });
    }

    const subject = await Subject.findById(subjectId)
      .populate('course', 'name code')
      .populate('semester', 'number');

    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found' });
    }

    const courseId = subject.course?._id || subject.course;
    const semNum = subject.semester?.number ?? (typeof subject.semester === 'number' ? subject.semester : undefined);

    // Find students enrolled in the same course + semester
    const query = {
      role: 'student',
      isActive: true
    };

    if (courseId) query.course = courseId;
    if (semNum !== undefined) query.semester = semNum;
    if (division) query.division = division.toUpperCase();

    let students = await User.find(query)
      .select('name email enrollmentNo rollNo semester division')
      .sort({ rollNo: 1, name: 1 });

    // Fallback: If 0 students found with strict course+semester filter, try broader search
    if (students.length === 0 && !division) {
      if (courseId) {
        students = await User.find({ role: 'student', course: courseId, isActive: true })
          .select('name email enrollmentNo rollNo semester division')
          .sort({ rollNo: 1, name: 1 });
      }
      if (students.length === 0) {
        students = await User.find({ role: 'student', isActive: true })
          .select('name email enrollmentNo rollNo semester division')
          .sort({ rollNo: 1, name: 1 });
      }
    }

    // Get all unique divisions present among students in this subject
    const divisions = [...new Set(students.map(s => s.division).filter(Boolean))].sort();

    res.json({
      success: true,
      count: students.length,
      data: students,
      divisions,
      subject: {
        _id: subject._id,
        name: subject.name,
        code: subject.code,
        course: subject.course,
        semester: subject.semester
      }
    });
  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Save / update attendance for a session
// @route   POST /api/attendance
// @access  Private (Faculty)
exports.saveAttendance = async (req, res) => {
  try {
    const { subjectId, date, period, division, records, remarks } = req.body;

    if (!subjectId || !date || !records || !Array.isArray(records)) {
      return res.status(400).json({
        success: false,
        message: 'Subject, date, and attendance records are required'
      });
    }

    const subject = await Subject.findById(subjectId).populate('semester', 'number');
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found' });
    }

    let semesterNumber = subject.semester?.number;
    if (typeof semesterNumber !== 'number') {
      if (typeof subject.semester === 'number') {
        semesterNumber = subject.semester;
      } else if (subject.semester) {
        const semDoc = await Semester.findById(subject.semester);
        semesterNumber = semDoc?.number;
      }
    }
    semesterNumber = Number(semesterNumber) || 1;

    // Get faculty profile for logged-in user (or fallback for admin)
    let faculty = await Faculty.findOne({ user: req.user._id });
    if (!faculty && req.user.role === 'admin') {
      if (subject.faculty) {
        faculty = await Faculty.findById(subject.faculty);
      }
      if (!faculty) {
        faculty = await Faculty.findOne();
      }
    }

    if (!faculty) {
      return res.status(403).json({ success: false, message: 'Faculty profile not found for this user' });
    }

    // Parse the date to midnight UTC to ensure consistent date matching
    const attendanceDate = new Date(date);
    attendanceDate.setHours(0, 0, 0, 0);

    // Check if attendance already exists for this combo
    let attendance = await Attendance.findOne({
      subject: subjectId,
      date: attendanceDate,
      period: period || 1,
      division: division?.toUpperCase() || undefined
    });

    if (attendance) {
      // Update existing
      attendance.records = records;
      attendance.remarks = remarks || '';
      await attendance.save();
    } else {
      // Create new
      attendance = await Attendance.create({
        subject: subjectId,
        faculty: faculty._id,
        course: subject.course?._id || subject.course,
        semester: semesterNumber,
        division: division?.toUpperCase() || undefined,
        date: attendanceDate,
        period: period || 1,
        records,
        remarks: remarks || ''
      });
    }

    res.status(201).json({
      success: true,
      message: `Attendance saved: ${attendance.totalPresent} present, ${attendance.totalAbsent} absent, ${attendance.totalLate} late`,
      data: attendance
    });
  } catch (error) {
    // Handle duplicate key error
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Attendance already recorded for this subject/date/period/division'
      });
    }
    console.error('Save attendance error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get attendance records for a subject (with date filters)
// @route   GET /api/attendance
// @access  Private (Faculty)
exports.getAttendance = async (req, res) => {
  try {
    const { subjectId, startDate, endDate, division } = req.query;

    const query = {};

    if (subjectId) query.subject = subjectId;
    if (division) query.division = division.toUpperCase();

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }

    // If user is faculty (not admin), restrict to their faculty ID
    if (req.user.role === 'faculty') {
      const faculty = await Faculty.findOne({ user: req.user._id });
      if (faculty) {
        query.faculty = faculty._id;
      }
    }

    const attendanceRecords = await Attendance.find(query)
      .populate('subject', 'name code')
      .populate('faculty', 'employeeId')
      .populate('records.student', 'name email enrollmentNo rollNo')
      .sort({ date: -1, period: 1 });

    res.json({
      success: true,
      count: attendanceRecords.length,
      data: attendanceRecords
    });
  } catch (error) {
    console.error('Get attendance error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single attendance record
// @route   GET /api/attendance/:id
// @access  Private (Faculty)
exports.getAttendanceById = async (req, res) => {
  try {
    const attendance = await Attendance.findById(req.params.id)
      .populate('subject', 'name code')
      .populate('faculty', 'employeeId')
      .populate('records.student', 'name email enrollmentNo rollNo');

    if (!attendance) {
      return res.status(404).json({ success: false, message: 'Attendance record not found' });
    }

    res.json({ success: true, data: attendance });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete attendance record
// @route   DELETE /api/attendance/:id
// @access  Private (Faculty)
exports.deleteAttendance = async (req, res) => {
  try {
    const attendance = await Attendance.findById(req.params.id);
    if (!attendance) {
      return res.status(404).json({ success: false, message: 'Attendance record not found' });
    }

    // Only allow the faculty who created it (or admin) to delete
    if (req.user.role === 'faculty') {
      const faculty = await Faculty.findOne({ user: req.user._id });
      if (!faculty || attendance.faculty.toString() !== faculty._id.toString()) {
        return res.status(403).json({ success: false, message: 'Not authorized to delete this record' });
      }
    }

    await Attendance.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Attendance record deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get attendance summary/stats for a subject
// @route   GET /api/attendance/summary
// @access  Private (Faculty)
exports.getAttendanceSummary = async (req, res) => {
  try {
    const { subjectId, division } = req.query;

    if (!subjectId) {
      return res.status(400).json({ success: false, message: 'Subject ID is required' });
    }

    const query = { subject: subjectId };
    if (division) query.division = division.toUpperCase();

    const allRecords = await Attendance.find(query)
      .populate('records.student', 'name email enrollmentNo rollNo')
      .sort({ date: 1 });

    const totalSessions = allRecords.length;

    // Build per-student summary
    const studentMap = {};

    for (const session of allRecords) {
      for (const record of session.records) {
        const studentId = record.student?._id?.toString();
        if (!studentId) continue;

        if (!studentMap[studentId]) {
          studentMap[studentId] = {
            student: record.student,
            present: 0,
            absent: 0,
            late: 0,
            total: 0
          };
        }

        studentMap[studentId].total++;
        studentMap[studentId][record.status]++;
      }
    }

    const studentSummaries = Object.values(studentMap).map(s => ({
      ...s,
      percentage: s.total > 0 ? Math.round((s.present + s.late) / s.total * 100) : 0
    }));

    // Sort by rollNo
    studentSummaries.sort((a, b) => (a.student.rollNo || '').localeCompare(b.student.rollNo || ''));

    res.json({
      success: true,
      data: {
        totalSessions,
        students: studentSummaries
      }
    });
  } catch (error) {
    console.error('Get attendance summary error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get attendance stats and history for the logged-in student
// @route   GET /api/attendance/my-attendance
// @access  Private (Student, Faculty, Admin)
exports.getMyAttendance = async (req, res) => {
  try {
    const studentId = req.user._id;

    // Find all attendance sessions that include this student
    const sessions = await Attendance.find({ 'records.student': studentId })
      .populate('subject', 'name code type course')
      .populate({
        path: 'faculty',
        populate: { path: 'user', select: 'name' }
      })
      .sort({ date: -1, period: -1 });

    const subjectMap = {};
    let totalSessions = 0;
    let totalPresent = 0;
    let totalAbsent = 0;
    let totalLate = 0;
    const history = [];

    for (const session of sessions) {
      if (!session.subject) continue;

      const studentRecord = session.records.find(
        r => r.student?.toString() === studentId.toString()
      );
      if (!studentRecord) continue;

      const subId = session.subject._id.toString();
      if (!subjectMap[subId]) {
        subjectMap[subId] = {
          subject: session.subject,
          faculty: session.faculty?.user?.name || 'Faculty',
          totalSessions: 0,
          present: 0,
          absent: 0,
          late: 0,
          percentage: 0
        };
      }

      subjectMap[subId].totalSessions++;
      totalSessions++;

      if (studentRecord.status === 'present') {
        subjectMap[subId].present++;
        totalPresent++;
      } else if (studentRecord.status === 'absent') {
        subjectMap[subId].absent++;
        totalAbsent++;
      } else if (studentRecord.status === 'late') {
        subjectMap[subId].late++;
        totalLate++;
      }

      history.push({
        _id: session._id,
        date: session.date,
        period: session.period,
        division: session.division,
        subject: session.subject,
        faculty: session.faculty?.user?.name || 'Faculty',
        status: studentRecord.status,
        remarks: session.remarks
      });
    }

    // Also include subjects from the student's enrolled course and semester
    // so they see all subjects even if attendance has not yet been taken for some
    if (req.user.course) {
      const allSubjects = await Subject.find({
        course: req.user.course,
        isActive: true
      }).populate('semester', 'number');

      for (const sub of allSubjects) {
        const subSemNum = sub.semester?.number ?? (typeof sub.semester === 'number' ? sub.semester : null);
        if (subSemNum !== null && req.user.semester && subSemNum !== req.user.semester) {
          continue; // belongs to different semester
        }
        const sId = sub._id.toString();
        if (!subjectMap[sId]) {
          subjectMap[sId] = {
            subject: {
              _id: sub._id,
              name: sub.name,
              code: sub.code,
              type: sub.type
            },
            faculty: 'Assigned Faculty',
            totalSessions: 0,
            present: 0,
            absent: 0,
            late: 0,
            percentage: 0
          };
        }
      }
    }

    // Compute percentage for each subject
    const subjects = Object.values(subjectMap).map(s => ({
      ...s,
      percentage: s.totalSessions > 0 ? Math.round(((s.present + s.late) / s.totalSessions) * 100) : 0
    }));

    // Sort subjects by code/name
    subjects.sort((a, b) => (a.subject.code || '').localeCompare(b.subject.code || ''));

    const overallPercentage = totalSessions > 0
      ? Math.round(((totalPresent + totalLate) / totalSessions) * 100)
      : 0;

    res.json({
      success: true,
      data: {
        overall: {
          totalSessions,
          present: totalPresent,
          absent: totalAbsent,
          late: totalLate,
          percentage: overallPercentage
        },
        subjects,
        history
      }
    });
  } catch (error) {
    console.error('Get my attendance error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

