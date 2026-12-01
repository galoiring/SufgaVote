import mongoose from 'mongoose';
import config from '../config/environment.js';

export const PHASES = ['registration', 'pre-contest', 'voting', 'closed', 'results'];

const settingsSchema = new mongoose.Schema(
  {
    season: { type: String, default: () => config.season },
    phase: { type: String, enum: PHASES, default: 'registration' },
    maxParticipants: { type: Number, default: null, min: 1 },
    votingEndsAt: { type: Date, default: null },
    event: {
      title: { type: String, default: 'תחרות הסופגניות 2026', trim: true, maxlength: 80 },
      date: { type: Date, default: () => new Date('2026-12-13T19:00:00+02:00') },
      location: { type: String, default: 'השר שפירא 19, בת ים', trim: true, maxlength: 120 },
      organizerWhatsApp: { type: String, default: '', match: /^(?:[1-9]\d{6,14})?$/ },
      notes: { type: String, default: '', trim: true, maxlength: 300 },
    },
    // Legacy flags from 2025 - kept only so old documents still load.
    votingOpen: { type: Boolean, select: false },
    resultsPublished: { type: Boolean, select: false },
  },
  { timestamps: true }
);

settingsSchema.statics.getInstance = async function getInstance() {
  let settings = await this.findOne();
  if (!settings) {
    settings = await this.create({});
  }
  return settings;
};

settingsSchema.methods.isVotingOpen = function isVotingOpen(now = new Date()) {
  if (this.phase !== 'voting') return false;
  if (this.votingEndsAt && now > this.votingEndsAt) return false;
  return true;
};

settingsSchema.methods.canEditEntries = function canEditEntries() {
  return this.phase === 'registration' || this.phase === 'pre-contest';
};

const Settings = mongoose.model('Settings', settingsSchema);

export default Settings;
