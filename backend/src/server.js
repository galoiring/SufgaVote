import express from 'express';
import cors from 'cors';
import path from 'path';
import config from './config/environment.js';
import connectDB from './config/database.js';
import { errorHandler } from './utils/errorHandler.js';
import publicRoutes from './routes/public.js';
import authRoutes from './routes/auth.js';
import meRoutes from './routes/me.js';
import adminRoutes from './routes/admin.js';

const app = express();

// Cloud Run / Render sit behind a proxy - needed for per-IP rate limiting
app.set('trust proxy', 1);

app.use(cors({
  origin: (origin, cb) => {
    if (!origin || config.cors.origins.includes(origin.replace(/\/$/, ''))) return cb(null, true);
    // Netlify deploy previews
    if (/^https:\/\/[a-z0-9-]+--sufgavote\.netlify\.app$/.test(origin)) return cb(null, true);
    return cb(null, false);
  },
}));

app.use(express.json({ limit: '100kb' }));

// Legacy (2025) disk photos, if any still exist
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.get('/', (req, res) => res.json({ success: true, message: 'SufgaVote API', season: config.season }));
app.get('/api/health', (req, res) => res.json({ status: 'OK', uptime: process.uptime() }));

app.use('/api', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', meRoutes);

app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));
app.use(errorHandler);

const startServer = async () => {
  await connectDB();
  app.listen(config.port, () => {
    console.log(`🍩 SufgaVote API (season ${config.season}, ${config.nodeEnv}) listening on :${config.port}`);
  });
};

process.on('unhandledRejection', (error) => {
  console.error('Unhandled Rejection:', error);
});

startServer();

export default app;
