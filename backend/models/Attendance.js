const mongoose = require('mongoose');

const attendanceRecordSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['present', 'absent', 'late'],
    required: true,
    default: 'absent'
  }
}, { _id: false });

const attendanceSchema = new mongoose.Schema({
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: [true, 'Subject is required']
  },
  faculty: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Faculty',
    required: [true, 'Faculty is required']
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: [true, 'Course is required']
  },
  semester: {
    type: Number,
    required: [true, 'Semester number is required'],
    min: 1,
    max: 12
  },
  division: {
    type: String,
    trim: true,
    uppercase: true
  },
  date: {
    type: Date,
    required: [true, 'Date is required']
  },
  period: {
    type: Number,
    min: 1,
    max: 8
  },
  records: [attendanceRecordSchema],
  totalPresent: {
    type: Number,
    default: 0
  },
  totalAbsent: {
    type: Number,
    default: 0
  },
  totalLate: {
    type: Number,
    default: 0
  },
  remarks: {
    type: String,
    trim: true,
    default: ''
  }
}, {
  timestamps: true
});

// Prevent duplicate attendance for same subject/date/period/division
attendanceSchema.index(
  { subject: 1, date: 1, period: 1, division: 1 },
  { unique: true }
);

// Pre-save: compute totals
attendanceSchema.pre('save', function(next) {
  this.totalPresent = this.records.filter(r => r.status === 'present').length;
  this.totalAbsent = this.records.filter(r => r.status === 'absent').length;
  this.totalLate = this.records.filter(r => r.status === 'late').length;
  next();
});

module.exports = mongoose.model('Attendance', attendanceSchema);
