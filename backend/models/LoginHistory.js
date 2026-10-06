const mongoose = require('mongoose');

const loginHistorySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  loginMethod: {
    type: String,
    enum: ['password', 'face', 'fingerprint'],
    required: true
  },
  ipAddress: {
    type: String,
    default: ''
  },
  userAgent: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['success', 'failed'],
    required: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('LoginHistory', loginHistorySchema);
