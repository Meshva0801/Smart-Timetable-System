const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Course name is required'],
    trim: true,
    maxlength: 200
  },
  code: {
    type: String,
    required: [true, 'Course code is required'],
    unique: true,
    uppercase: true,
    trim: true,
    maxlength: 20
  },
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    required: [true, 'Department is required']
  },
  duration: {
    type: Number,
    required: [true, 'Duration in years is required'],
    min: 1,
    max: 6
  },
  type: {
    type: String,
    enum: ['UG', 'PG', 'Diploma', 'Certificate'],
    required: [true, 'Course type is required']
  },
  totalSemesters: {
    type: Number,
    required: true,
    min: 1,
    max: 12
  },
  description: {
    type: String,
    trim: true,
    default: ''
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Course', courseSchema);
