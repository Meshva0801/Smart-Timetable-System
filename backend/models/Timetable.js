const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema({
  period: {
    type: Number,
    required: true,
    min: 1,
    max: 8
  },
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject'
  },
  faculty: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Faculty'
  },
  room: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'roomModel'
  },
  roomModel: {
    type: String,
    enum: ['Classroom', 'Laboratory'],
    default: 'Classroom'
  },
  type: {
    type: String,
    enum: ['theory', 'lab', 'free', 'break'],
    default: 'free'
  }
}, { _id: false });

const dayScheduleSchema = new mongoose.Schema({
  day: {
    type: String,
    enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
    required: true
  },
  slots: [slotSchema]
}, { _id: false });

const timetableSchema = new mongoose.Schema({
  semester: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Semester',
    required: [true, 'Semester is required']
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: [true, 'Course is required']
  },
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    required: [true, 'Department is required']
  },
  academicYear: {
    type: String,
    required: [true, 'Academic year is required'],
    trim: true
  },
  schedule: [dayScheduleSchema],
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'draft'
  },
  generatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  conflicts: [{
    description: String,
    severity: {
      type: String,
      enum: ['low', 'medium', 'high']
    },
    resolved: {
      type: Boolean,
      default: false
    }
  }],
  periodsPerDay: {
    type: Number,
    default: 8
  },
  workingDays: {
    type: [String],
    default: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Timetable', timetableSchema);
