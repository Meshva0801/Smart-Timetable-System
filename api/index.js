const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');
try {
  require('dotenv').config({ path: require('path').resolve(__dirname, '../backend/.env') });
} catch (e) {
  // In Vercel, env vars are injected directly
}

const app = express();

// Middleware
app.use(cors());
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// MongoDB connection caching for serverless
let cachedDb = null;
async function connectDB() {
  if (cachedDb && mongoose.connection.readyState === 1) {
    return cachedDb;
  }
  const conn = await mongoose.connect(process.env.MONGODB_URI);
  cachedDb = conn;
  return conn;
}

// Connect before handling requests
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error('MongoDB Connection Error:', error.message);
    res.status(500).json({ success: false, message: 'Database connection error' });
  }
});

// API Routes
app.use('/api/auth', require('../backend/routes/auth'));
app.use('/api/dashboard', require('../backend/routes/dashboard'));
app.use('/api/departments', require('../backend/routes/departments'));
app.use('/api/courses', require('../backend/routes/courses'));
app.use('/api/semesters', require('../backend/routes/semesters'));
app.use('/api/subjects', require('../backend/routes/subjects'));
app.use('/api/faculty', require('../backend/routes/faculty'));
app.use('/api/classrooms', require('../backend/routes/classrooms'));
app.use('/api/laboratories', require('../backend/routes/laboratories'));
app.use('/api/timetable', require('../backend/routes/timetable'));
app.use('/api/notifications', require('../backend/routes/notifications'));
app.use('/api/users', require('../backend/routes/users'));
app.use('/api/attendance', require('../backend/routes/attendance'));
app.use('/api/reports', require('../backend/routes/reports'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Smart Timetable API is running', timestamp: new Date() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

module.exports = app;
