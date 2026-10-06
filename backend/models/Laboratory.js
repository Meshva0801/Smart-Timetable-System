const mongoose = require('mongoose');

const laboratorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Laboratory name is required'],
    unique: true,
    trim: true,
    maxlength: 100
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
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department'
  },
  equipment: [{
    type: String,
    trim: true
  }],
  labType: {
    type: String,
    enum: ['computer', 'electronics', 'mechanical', 'chemistry', 'physics', 'biology', 'general'],
    default: 'general'
  },
  isAvailable: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Laboratory', laboratorySchema);
