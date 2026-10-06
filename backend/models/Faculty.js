const mongoose = require('mongoose');

const facultySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User reference is required']
  },
  employeeId: {
    type: String,
    required: [true, 'Employee ID is required'],
    unique: true,
    trim: true
  },
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    required: [true, 'Department is required']
  },
  designation: {
    type: String,
    enum: ['Professor', 'Associate Professor', 'Assistant Professor', 'Lecturer', 'Lab Assistant', 'HOD'],
    required: [true, 'Designation is required']
  },
  specialization: {
    type: String,
    trim: true,
    default: ''
  },
  qualification: {
    type: String,
    trim: true,
    default: ''
  },
  // Availability matrix: which day/slot combos the faculty is available
  availability: {
    monday: { type: [Boolean], default: [true, true, true, true, true, true, true, true] },
    tuesday: { type: [Boolean], default: [true, true, true, true, true, true, true, true] },
    wednesday: { type: [Boolean], default: [true, true, true, true, true, true, true, true] },
    thursday: { type: [Boolean], default: [true, true, true, true, true, true, true, true] },
    friday: { type: [Boolean], default: [true, true, true, true, true, true, true, true] },
    saturday: { type: [Boolean], default: [true, true, true, true, true, true, true, true] }
  },
  maxHoursPerDay: {
    type: Number,
    default: 6,
    min: 1,
    max: 8
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Faculty', facultySchema);
