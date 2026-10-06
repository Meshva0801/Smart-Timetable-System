const ActivityLog = require('../models/ActivityLog');

const logActivity = (action, module) => {
  return async (req, res, next) => {
    // Log after the response is sent
    const originalSend = res.send;
    res.send = function (body) {
      // Only log successful operations
      if (res.statusCode >= 200 && res.statusCode < 300 && req.user) {
        ActivityLog.create({
          user: req.user._id,
          action,
          module,
          details: `${req.method} ${req.originalUrl}`,
          ipAddress: req.ip || req.connection.remoteAddress
        }).catch(err => console.error('Activity log error:', err));
      }
      originalSend.call(this, body);
    };
    next();
  };
};

module.exports = logActivity;
