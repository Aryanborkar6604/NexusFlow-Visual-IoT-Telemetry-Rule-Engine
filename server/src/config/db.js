
import mongoose from 'mongoose';
import { ENV } from './env.js';

// Connect to MongoDB
export async function connectDB() {
  try {
    // Avoid creating another connection if already connected
    if (mongoose.connection.readyState === 1) {
      console.log('[MongoDB] Already connected.');
      return true;
    }

    const conn = await mongoose.connect(ENV.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });

    console.log(
      `[MongoDB] Connected successfully: ${conn.connection.host}`
    );

    return true;
  } catch (error) {
    console.warn(
      `[MongoDB] Connection failed: ${error.message}`
    );

    console.warn(
      '[MongoDB] NexusFlow will continue using in-memory storage.'
    );

    return false;
  }
}

// Check actual MongoDB connection status
export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}
