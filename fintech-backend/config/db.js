const mongoose = require('mongoose');
const { mongoArgs } = require('./mongo');

let connecting;

// Safe to call on every request: it connects once and shares the attempt. After
// a failure the next call tries again, so the server recovers by itself.
const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return;
  connecting ??= mongoose
    .connect(...mongoArgs())
    .then((conn) => console.log(`MongoDB Connected: ${conn.connection.host}`))
    .finally(() => { connecting = undefined; });
  await connecting;
};

// Answers 503 instead of letting requests hang while the database is away
const requireDB = async (req, res, next) => {
  try {
    await connectDB();
  } catch (error) {
    console.error(`Error connecting to MongoDB: ${error.message}`);
    return res.status(503).json({ success: false, message: 'Service is temporarily unavailable. Please try again.' });
  }
  next();
};

module.exports = { connectDB, requireDB };
