import mongoose from 'mongoose';
import { env } from './env.js';

let dbConnected = false;

export async function connectDatabase() {
  if (!env.mongodbUri) {
    console.warn('[DB] MONGODB_URI not set. Using local JSON fallback store.');
    return false;
  }

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 3000,
    });
    dbConnected = true;
    console.log('[DB] Connected to MongoDB.');
    return true;
  } catch (err) {
    dbConnected = false;
    console.warn(`[DB] MongoDB unavailable (${err.message}). Using local JSON fallback store.`);
    return false;
  }
}

export function isDatabaseConnected() {
  return dbConnected && mongoose.connection.readyState === 1;
}
