import { Settings, Sufgania } from '../models/index.js';
import { ApiError, asyncHandler } from '../utils/errorHandler.js';
import { signCoupleToken } from '../middleware/auth.js';
import { logActivity } from '../services/activityService.js';
import {
  createEntry, updateEntry, setEntryPhoto, serializeMe, registrationStats,
} from '../services/entryService.js';

/** Public self-registration */
export const register = asyncHandler(async (req, res) => {
  const settings = await Settings.getInstance();
  if (settings.phase !== 'registration') {
    throw new ApiError(403, 'Registration is closed', [], 'REGISTRATION_CLOSED');
  }
  const stats = await registrationStats();
  if (stats.isFull) {
    throw new ApiError(403, 'Registration is full', [], 'REGISTRATION_FULL');
  }

  const { partner1, partner2, sufganiaName, description } = req.body;
  const { couple, sufgania } = await createEntry({
    partner1, partner2, sufganiaName, description, file: req.file, registeredBy: 'self',
  });

  await logActivity('couple_registered', couple.coupleName, sufgania.name ? `registered with "${sufgania.name}"` : 'registered', {
    coupleId: couple._id,
  });

  res.status(201).json({
    success: true,
    token: signCoupleToken(couple),
    user: serializeMe(couple, sufgania),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const sufgania = await Sufgania.findOne({ coupleId: req.couple._id });
  res.json({ success: true, user: serializeMe(req.couple, sufgania) });
});

const assertCanEdit = async () => {
  const settings = await Settings.getInstance();
  if (!settings.canEditEntries()) {
    throw new ApiError(403, 'Entries are locked once voting starts', [], 'ENTRIES_LOCKED');
  }
};

export const updateMe = asyncHandler(async (req, res) => {
  await assertCanEdit();
  const { partner1, partner2, sufganiaName, description } = req.body;
  const { couple, sufgania } = await updateEntry(req.couple, { partner1, partner2, sufganiaName, description });
  await logActivity('entry_updated', couple.coupleName, 'updated their entry');
  res.json({ success: true, token: signCoupleToken(couple), user: serializeMe(couple, sufgania) });
});

export const uploadMyPhoto = asyncHandler(async (req, res) => {
  await assertCanEdit();
  if (!req.file) throw new ApiError(400, 'Photo is required');
  const sufgania = await setEntryPhoto(req.couple, req.file);
  await logActivity('photo_uploaded', req.couple.coupleName, 'uploaded a photo');
  res.json({ success: true, user: serializeMe(req.couple, sufgania) });
});
