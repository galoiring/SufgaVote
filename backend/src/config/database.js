import mongoose from 'mongoose';
import config from './environment.js';
import { Couple, Sufgania, Vote, Comment, Settings, Activity, Photo, TrashTalk, AwardVote } from '../models/index.js';

/**
 * One-time, idempotent data migrations.
 * - Documents created before seasons existed are archived under the previous season.
 * - The old votingOpen/resultsPublished settings become the new phase model.
 * - Indexes are synced so the old global unique index on coupleName is dropped.
 */
const migrate = async () => {
  const previousSeason = String(Number(config.season) - 1);
  const noSeason = { season: { $exists: false } };

  for (const Model of [Couple, Sufgania, Vote, Comment, Activity]) {
    const res = await Model.updateMany(noSeason, { $set: { season: previousSeason } });
    if (res.modifiedCount) {
      console.log(`✓ Archived ${res.modifiedCount} ${Model.modelName} docs as season ${previousSeason}`);
    }
  }

  const legacySettings = await Settings.collection.findOne({ phase: { $exists: false } });
  if (legacySettings) {
    await Settings.collection.updateOne(
      { _id: legacySettings._id },
      {
        $set: { phase: 'registration', season: config.season, votingEndsAt: null },
        $unset: { votingOpen: '', resultsPublished: '' },
      }
    );
    console.log('✓ Migrated settings to phase model (phase = registration)');
  }

  const settings = await Settings.getInstance();
  if (settings.season !== config.season) {
    console.log(`✓ Starting new season ${config.season} (was ${settings.season})`);
    settings.season = config.season;
    settings.phase = 'registration';
    settings.votingEndsAt = null;
    await settings.save();
  }

  for (const Model of [Couple, Sufgania, Vote, Comment, Settings, Activity, Photo, TrashTalk, AwardVote]) {
    await Model.syncIndexes();
  }
};

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(config.database.url);
    console.log(`✓ MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    await migrate();
    return true;
  } catch (error) {
    console.error('✗ MongoDB connection error:', error.message);
    process.exit(1);
  }
};

mongoose.connection.on('error', (err) => {
  console.error('✗ Mongoose connection error:', err.message);
});

mongoose.connection.on('disconnected', () => {
  console.log('⚠ Mongoose disconnected');
});

process.on('SIGINT', async () => {
  await mongoose.connection.close();
  process.exit(0);
});

export default connectDB;
