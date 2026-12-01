import config from '../config/environment.js';
import { Couple, Sufgania, Comment, Settings } from '../models/index.js';
import { PHASES } from '../models/Settings.js';
import { ApiError, asyncHandler } from '../utils/errorHandler.js';
import { calculateRankings } from '../services/rankingService.js';
import { getRecentActivities, logActivity } from '../services/activityService.js';
import { generateUniqueCode } from '../utils/codeGenerator.js';
import {
  createEntry, updateEntry, setEntryPhoto, deleteEntry, serializeEntry,
} from '../services/entryService.js';

const serializeAdminEntry = (couple) => ({
  id: couple._id.toString(),
  coupleName: couple.coupleName,
  partner1: couple.partner1,
  partner2: couple.partner2,
  loginCode: couple.loginCode,
  hasVoted: couple.hasVoted,
  votedAt: couple.votedAt,
  registeredBy: couple.registeredBy,
  createdAt: couple.createdAt,
  entry: couple.sufgania ? serializeEntry(couple.sufgania) : null,
});

const findCouple = async (id) => {
  const couple = await Couple.findOne({ _id: id, season: config.season });
  if (!couple) throw new ApiError(404, 'Couple not found');
  return couple;
};

const loadAdminEntry = async (id) => {
  const couple = await Couple.findById(id).populate('sufgania');
  return serializeAdminEntry(couple);
};

export const getEntries = asyncHandler(async (req, res) => {
  const couples = await Couple.find({ season: config.season }).populate('sufgania');
  const list = couples.map(serializeAdminEntry).sort(
    (a, b) => (a.entry?.entryNumber ?? 999) - (b.entry?.entryNumber ?? 999)
      || a.coupleName.localeCompare(b.coupleName)
  );
  res.json({ success: true, data: list });
});

export const createAdminEntry = asyncHandler(async (req, res) => {
  const { partner1, partner2, coupleName, sufganiaName, description } = req.body;
  const { couple, sufgania } = await createEntry({
    partner1, partner2, coupleName, sufganiaName, description, file: req.file, registeredBy: 'admin',
  });
  await logActivity('couple_created', 'Admin', `added "${couple.coupleName}"`);
  res.status(201).json({ success: true, data: await loadAdminEntry(couple._id) });
});

export const updateAdminEntry = asyncHandler(async (req, res) => {
  const couple = await findCouple(req.params.id);
  const { partner1, partner2, coupleName, sufganiaName, description, entryNumber } = req.body;
  await updateEntry(couple, {
    partner1, partner2, coupleName, sufganiaName, description,
    entryNumber: entryNumber === undefined || entryNumber === '' ? undefined : Number(entryNumber),
  });
  res.json({ success: true, data: await loadAdminEntry(couple._id) });
});

export const uploadAdminPhoto = asyncHandler(async (req, res) => {
  const couple = await findCouple(req.params.id);
  if (!req.file) throw new ApiError(400, 'Photo is required');
  await setEntryPhoto(couple, req.file);
  await logActivity('photo_uploaded', 'Admin', `uploaded a photo for "${couple.coupleName}"`);
  res.json({ success: true, data: await loadAdminEntry(couple._id) });
});

export const deleteAdminEntry = asyncHandler(async (req, res) => {
  const couple = await findCouple(req.params.id);
  await deleteEntry(couple);
  await logActivity('couple_deleted', 'Admin', `removed "${couple.coupleName}"`);
  res.json({ success: true });
});

export const regenerateCode = asyncHandler(async (req, res) => {
  const couple = await findCouple(req.params.id);
  const codes = new Set((await Couple.find().select('loginCode').lean()).map((c) => c.loginCode));
  couple.loginCode = generateUniqueCode(codes);
  await couple.save();
  res.json({ success: true, data: await loadAdminEntry(couple._id) });
});

/** Re-assigns entry numbers 1..N in random order so numbers don't reveal registration order. */
export const shuffleNumbers = asyncHandler(async (req, res) => {
  const settings = await Settings.getInstance();
  if (!settings.canEditEntries()) {
    throw new ApiError(403, 'Entry numbers are locked once voting starts');
  }
  const entries = await Sufgania.find({ season: config.season });
  const numbers = entries.map((_, i) => i + 1);
  for (let i = numbers.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
  }
  await Sufgania.bulkWrite(entries.map((e, i) => ({
    updateOne: { filter: { _id: e._id }, update: { $set: { entryNumber: numbers[i] } } },
  })));
  res.json({ success: true });
});

export const getResults = asyncHandler(async (req, res) => {
  const data = await calculateRankings();
  res.json({ success: true, data });
});

export const getComments = asyncHandler(async (req, res) => {
  const comments = await Comment.find({ season: config.season })
    .populate('voter', 'coupleName')
    .populate('sufgania', 'name entryNumber')
    .sort({ updatedAt: -1 })
    .lean({ virtuals: true });
  res.json({
    success: true,
    data: comments.map((c) => ({
      id: c._id,
      text: c.commentText,
      voter: c.voter?.coupleName || '—',
      entryName: c.sufgania?.name || '—',
      entryNumber: c.sufgania?.entryNumber ?? null,
      updatedAt: c.updatedAt,
    })),
  });
});

export const getSettings = asyncHandler(async (req, res) => {
  const settings = await Settings.getInstance();
  res.json({ success: true, data: settings });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const settings = await Settings.getInstance();
  const { phase, maxParticipants, votingEndsAt, event } = req.body;

  if (event?.organizerWhatsApp !== undefined) {
    const input = event.organizerWhatsApp;
    const number = typeof input === 'string'
      ? input.trim().replace(/[\s()-]/g, '').replace(/^(?:\+|00)/, '')
      : '';
    if (typeof input !== 'string' || (input.trim() && !/^[1-9]\d{6,14}$/.test(number))) {
      throw new ApiError(400, 'Enter a WhatsApp number with its country code.', [], 'INVALID_WHATSAPP');
    }
    settings.event.organizerWhatsApp = number;
  }
  if (phase !== undefined) {
    if (!PHASES.includes(phase)) throw new ApiError(400, 'Invalid phase');
    if (phase !== settings.phase) {
      await logActivity('phase_changed', 'Admin', `moved the contest to "${phase}"`, { from: settings.phase, to: phase });
    }
    settings.phase = phase;
  }
  if (maxParticipants !== undefined) {
    settings.maxParticipants = maxParticipants ? Number(maxParticipants) : null;
  }
  if (votingEndsAt !== undefined) {
    settings.votingEndsAt = votingEndsAt ? new Date(votingEndsAt) : null;
  }
  if (event && typeof event === 'object') {
    for (const key of ['title', 'location', 'notes']) {
      if (event[key] !== undefined) settings.event[key] = event[key];
    }
    if (event.date !== undefined) settings.event.date = event.date ? new Date(event.date) : null;
  }
  await settings.save();
  res.json({ success: true, data: settings });
});

export const getActivities = asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 30, 100);
  res.json({ success: true, data: await getRecentActivities(limit) });
});
