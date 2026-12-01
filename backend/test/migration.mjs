// Verifies that a 2025-shaped database is archived and migrated on startup.
import assert from 'node:assert/strict';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

const mongod = await MongoMemoryServer.create();
const uri = mongod.getUri('legacy');
const raw = await mongoose.createConnection(uri).asPromise();
const coupleId = new mongoose.Types.ObjectId();
const sufId = new mongoose.Types.ObjectId();
await raw.collection('couples').createIndex({ coupleName: 1 }, { unique: true });
await raw.collection('couples').insertOne({ _id: coupleId, coupleName: 'Old Couple', loginCode: 'OLD123', hasVoted: true });
await raw.collection('sufganias').insertOne({ _id: sufId, name: 'Old Donut', coupleId, photoUrl: '/uploads/x.jpg' });
await raw.collection('votes').insertOne({ voterCoupleId: coupleId, sufganiaId: sufId, category: 'taste', rank: 1 });
await raw.collection('settings').insertOne({ votingOpen: true, resultsPublished: true, votingEndsAt: new Date('2025-12-20') });
await raw.close();

process.env.MONGODB_URI = uri;
const { default: connectDB } = await import('../src/config/database.js');
const { Couple, Settings, Vote } = await import('../src/models/index.js');
await connectDB();

assert.equal((await Couple.findOne({ loginCode: 'OLD123' })).season, '2025');
assert.equal((await Vote.findOne()).season, '2025');
const s = await Settings.getInstance();
assert.equal(s.phase, 'registration');
assert.equal(s.season, '2026');
assert.equal(s.votingEndsAt, null);
const idx = await Couple.collection.indexes();
assert.ok(!idx.some((i) => i.name === 'coupleName_1'), 'old unique index dropped');
// Same couple name can register again this season
await Couple.create({ season: '2026', coupleName: 'Old Couple', loginCode: 'NEW123' });

console.log('✅ migration test passed');
await mongoose.disconnect();
await mongod.stop();
process.exit(0);
