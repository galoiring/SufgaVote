import config from '../config/environment.js';
import { Couple, Sufgania, Vote, Comment, Photo, Settings } from '../models/index.js';
import { ApiError } from '../utils/errorHandler.js';
import { generateUniqueCode } from '../utils/codeGenerator.js';

export const photoUrlFor = (sufgania) => {
  if (!sufgania) return null;
  if (sufgania.photoId) {
    // Cache-busting by photo id: a new upload gets a new id.
    return `/api/photos/${sufgania.photoId}`;
  }
  return sufgania.photoUrl || null;
};

export const buildCoupleName = (partner1, partner2) =>
  [partner1, partner2].map((p) => (p || '').trim()).filter(Boolean).join(' & ');

/** Public shape of an entry (sufgania). Couple identity only when requested. */
export const serializeEntry = (sufgania, { withCouple = false } = {}) => {
  const out = {
    id: sufgania._id.toString(),
    entryNumber: sufgania.entryNumber ?? null,
    // Unnamed entries (pre-registration) get a placeholder so every screen has something to show
    name: sufgania.name || (sufgania.entryNumber ? `סופגניה #${sufgania.entryNumber}` : 'סופגניה'),
    named: Boolean(sufgania.name),
    description: sufgania.description || '',
    photoUrl: photoUrlFor(sufgania),
  };
  if (withCouple && sufgania.couple) {
    out.couple = {
      id: sufgania.couple._id.toString(),
      coupleName: sufgania.couple.coupleName,
    };
  }
  return out;
};

/** Shape returned to the couple themselves (their own data). */
export const serializeMe = (couple, sufgania) => ({
  id: couple._id.toString(),
  role: 'couple',
  coupleName: couple.coupleName,
  partner1: couple.partner1,
  partner2: couple.partner2,
  loginCode: couple.loginCode,
  hasVoted: couple.hasVoted,
  entry: sufgania ? serializeEntry(sufgania) : null,
});

const nextEntryNumber = async () => {
  const last = await Sufgania.findOne({ season: config.season, entryNumber: { $ne: null } })
    .sort({ entryNumber: -1 })
    .select('entryNumber')
    .lean();
  return (last?.entryNumber || 0) + 1;
};

export const savePhoto = async (file, previousPhotoId = null) => {
  if (!file) return null;
  const photo = await Photo.create({
    data: file.buffer,
    contentType: file.mimetype,
    size: file.size,
  });
  if (previousPhotoId) {
    await Photo.deleteOne({ _id: previousPhotoId });
  }
  return photo._id;
};

/**
 * Creates a couple and its sufgania in one go.
 */
export const createEntry = async ({ partner1, partner2, coupleName, sufganiaName, description, file, registeredBy }) => {
  const name = (coupleName || buildCoupleName(partner1, partner2)).trim();
  if (!name) throw new ApiError(400, 'Couple name is required', [], 'VALIDATION');

  const existing = await Couple.findOne({ season: config.season, coupleName: name }).collation({ locale: 'he', strength: 2 });
  if (existing) {
    throw new ApiError(409, 'A couple with this name is already registered', [], 'DUPLICATE_NAME');
  }

  const codes = new Set((await Couple.find().select('loginCode').lean()).map((c) => c.loginCode));
  const couple = await Couple.create({
    season: config.season,
    coupleName: name,
    partner1: partner1 || '',
    partner2: partner2 || '',
    loginCode: generateUniqueCode(codes),
    registeredBy,
  });

  try {
    const photoId = await savePhoto(file);
    const sufgania = await Sufgania.create({
      season: config.season,
      name: sufganiaName || '',
      description: description || '',
      coupleId: couple._id,
      entryNumber: await nextEntryNumber(),
      photoId,
    });
    return { couple, sufgania };
  } catch (err) {
    // Don't leave a half-created registration behind
    await Couple.deleteOne({ _id: couple._id });
    throw err;
  }
};

export const updateEntry = async (couple, { partner1, partner2, coupleName, sufganiaName, description, entryNumber }) => {
  if (partner1 !== undefined) couple.partner1 = partner1;
  if (partner2 !== undefined) couple.partner2 = partner2;
  const newName = coupleName || (partner1 !== undefined || partner2 !== undefined
    ? buildCoupleName(couple.partner1, couple.partner2)
    : null);
  if (newName && newName !== couple.coupleName) {
    const clash = await Couple.findOne({ season: config.season, coupleName: newName, _id: { $ne: couple._id } })
      .collation({ locale: 'he', strength: 2 });
    if (clash) throw new ApiError(409, 'A couple with this name is already registered', [], 'DUPLICATE_NAME');
    couple.coupleName = newName;
  }
  await couple.save();

  let sufgania = await Sufgania.findOne({ coupleId: couple._id });
  if (sufgania) {
    if (sufganiaName !== undefined) sufgania.name = sufganiaName;
    if (description !== undefined) sufgania.description = description;
    if (entryNumber !== undefined) sufgania.entryNumber = entryNumber;
    await sufgania.save();
  } else if (sufganiaName) {
    sufgania = await Sufgania.create({
      season: config.season,
      name: sufganiaName,
      description: description || '',
      coupleId: couple._id,
      entryNumber: entryNumber || (await nextEntryNumber()),
    });
  }
  return { couple, sufgania };
};

export const setEntryPhoto = async (couple, file) => {
  const sufgania = await Sufgania.findOne({ coupleId: couple._id });
  if (!sufgania) throw new ApiError(404, 'Entry not found');
  sufgania.photoId = await savePhoto(file, sufgania.photoId);
  sufgania.photoUrl = null;
  await sufgania.save();
  return sufgania;
};

/** Deletes a couple and everything that belongs to or references it. */
export const deleteEntry = async (couple) => {
  const sufgania = await Sufgania.findOne({ coupleId: couple._id });
  if (sufgania) {
    await Vote.deleteMany({ sufganiaId: sufgania._id });
    await Comment.deleteMany({ sufganiaId: sufgania._id });
    if (sufgania.photoId) await Photo.deleteOne({ _id: sufgania.photoId });
    await sufgania.deleteOne();
  }
  await Vote.deleteMany({ voterCoupleId: couple._id });
  await Comment.deleteMany({ voterCoupleId: couple._id });
  await couple.deleteOne();
};

export const registrationStats = async () => {
  const settings = await Settings.getInstance();
  const count = await Couple.countDocuments({ season: config.season });
  return {
    count,
    maxParticipants: settings.maxParticipants,
    isFull: settings.maxParticipants ? count >= settings.maxParticipants : false,
  };
};
