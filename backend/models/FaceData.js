const mongoose = require('mongoose');

const faceDataSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Store face descriptor arrays from face-api.js (128-dimensional Float32Array per detection)
  descriptors: {
    type: [[Number]],
    required: true
  },
  label: {
    type: String,
    required: true
  },
  // Snapshot image stored as base64 for reference
  faceImage: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

// Only one face data record per user
faceDataSchema.index({ user: 1 }, { unique: true });

module.exports = mongoose.model('FaceData', faceDataSchema);
