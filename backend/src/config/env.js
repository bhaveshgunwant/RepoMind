import dotenv from 'dotenv';

dotenv.config();

const rawOrigins = process.env.FRONTEND_URL || 'http://localhost:5173';
const frontendOrigins = rawOrigins
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

export const env = {
  port: Number(process.env.PORT) || 5001,
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: frontendOrigins[0] || 'http://localhost:5173',
  frontendOrigins,
  allowVercelPreviews: process.env.ALLOW_VERCEL_PREVIEWS === 'true',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
  googleCloudProject: process.env.GOOGLE_CLOUD_PROJECT || 'projects/1081906556505',
  googleCloudProjectNumber: process.env.GOOGLE_CLOUD_PROJECT_NUMBER || '1081906556505',
  mongodbUri: process.env.MONGODB_URI || '',
  githubToken: process.env.GITHUB_TOKEN || '',
};
