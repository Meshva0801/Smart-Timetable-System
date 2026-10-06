const User = require('../models/User');
const Department = require('../models/Department');
const Course = require('../models/Course');
const Subject = require('../models/Subject');
const Faculty = require('../models/Faculty');
const Classroom = require('../models/Classroom');
const Laboratory = require('../models/Laboratory');
const Timetable = require('../models/Timetable');
const LoginHistory = require('../models/LoginHistory');
const ActivityLog = require('../models/ActivityLog');

exports.getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalFaculties,
      totalDepartments,
      totalCourses,
      totalSubjects,
      totalClassrooms,
      totalLaboratories,
      totalTimetables,
      recentActivity,
      recentLogins
    ] = await Promise.all([
      User.countDocuments(),
      Faculty.countDocuments({ isActive: true }),
      Department.countDocuments({ isActive: true }),
      Course.countDocuments({ isActive: true }),
      Subject.countDocuments({ isActive: true }),
      Classroom.countDocuments({ isAvailable: true }),
      Laboratory.countDocuments({ isAvailable: true }),
      Timetable.countDocuments(),
      ActivityLog.find().sort({ createdAt: -1 }).limit(10).populate('user', 'name role'),
      LoginHistory.find({ status: 'success' }).sort({ createdAt: -1 }).limit(5).populate('user', 'name role')
    ]);

    res.json({
      success: true,
      data: {
        totalUsers,
        totalFaculties,
        totalDepartments,
        totalCourses,
        totalSubjects,
        totalClassrooms,
        totalLaboratories,
        totalTimetables,
        recentActivity,
        recentLogins
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
