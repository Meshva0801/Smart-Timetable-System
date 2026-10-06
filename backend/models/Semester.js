const mongoose = require('mongoose');

const semesterSchema = new mongoose.Schema({
  number: {
    type: Number,
    required: [true, 'Semester number is required'],
    min: 1,
    max: 12
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: [true, 'Course is required']
  },
  year: {
    type: String,
    required: [true, 'Academic year is required'],
    trim: true
  },
  startDate: {
    type: Date
  },
  endDate: {
    type: Date
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Compound unique: same semester number in same course for same year
semesterSchema.index({ number: 1, course: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('Semester', semesterSchema);
