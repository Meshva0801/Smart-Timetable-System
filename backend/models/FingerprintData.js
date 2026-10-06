const mongoose = require('mongoose');

const fingerprintDataSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  credentialId: {
    type: String,
    required: true
  },
  publicKey: {
    type: String,
    required: true
  },
  counter: {
    type: Number,
    default: 0
  },
  transports: [{
    type: String
  }]
}, {
  timestamps: true
});

fingerprintDataSchema.index({ user: 1 }, { unique: true });

module.exports = mongoose.model('FingerprintData', fingerprintDataSchema);
