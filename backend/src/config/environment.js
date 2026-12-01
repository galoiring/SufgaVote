import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

const requireInProduction = (name, devFallback) => {
  const value = process.env[name];
  if (value) return value;
  if (isProduction) {
    throw new Error(`Missing required environment variable ${name}`);
  }
  return devFallback;
};

export const config = {
  port: process.env.PORT || 3001,
  nodeEnv,
  isProduction,

  database: {
    url: process.env.MONGODB_URI || process.env.DATABASE_URL || 'mongodb://localhost:27017/sufgavote',
  },

  jwt: {
    secret: requireInProduction('JWT_SECRET', 'dev-secret-change-in-production'),
    // Couples register days before the contest and should stay signed in until it ends.
    coupleExpiresIn: '45d',
    adminExpiresIn: '7d',
  },

  admin: {
    password: requireInProduction('ADMIN_PASSWORD', 'admin123'),
  },

  // The current contest season. Data from earlier seasons is kept but hidden.
  season: process.env.CONTEST_SEASON || '2026',

  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE, 10) || 6 * 1024 * 1024, // 6MB
  },

  cors: {
    // Comma separated list of allowed origins
    origins: (process.env.FRONTEND_URL || 'http://localhost:3000,http://localhost:5173')
      .split(',')
      .map((o) => o.trim().replace(/\/$/, ''))
      .filter(Boolean),
  },
};

export default config;
