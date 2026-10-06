const mongoose = require('mongoose');

const classroomSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Classroom name is required'],
    unique: true,
    trim: true,
    maxlength: 50
  },
  building: {
    type: String,
    trim: true,
    default: ''
  },
  floor: {
    type: Number,
    default: 0
  },
  capacity: {
    type: Number,
    required: [true, 'Capacity is required'],
    min: 1
  },
  type: {
    type: String,
    enum: ['lecture', 'seminar', 'auditorium', 'tutorial'],
    default: 'lecture'
  },
  facilities: [{
    type: String,
    trim: true
  }],
  isAvailable: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Classroom', classroomSchema);
