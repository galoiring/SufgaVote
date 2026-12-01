import config from '../config/environment.js';
import { Settings, Photo } from '../models/index.js';
import { asyncHandler, ApiError } from '../utils/errorHandler.js';
import { registrationStats } from '../services/entryService.js';

/** Everything the landing page needs to decide what to show. */
export const getStatus = asyncHandler(async (req, res) => {
  const settings = await Settings.getInstance();
  const reg = await registrationStats();
  res.json({
    success: true,
    data: {
      season: config.season,
      phase: settings.phase,
      votingOpen: settings.isVotingOpen(),
      votingEndsAt: settings.votingEndsAt,
      event: settings.event,
      registration: {
        open: settings.phase === 'registration' && !reg.isFull,
        count: reg.count,
        maxParticipants: reg.maxParticipants,
        isFull: reg.isFull,
      },
      serverTime: new Date().toISOString(),
    },
  });
});

export const getPhoto = asyncHandler(async (req, res) => {
  const photo = await Photo.findById(req.params.id).lean();
  if (!photo) throw new ApiError(404, 'Photo not found');
  res.set({
    'Content-Type': photo.contentType,
    'Content-Length': photo.size,
    // Photo ids change on every upload, so they can be cached forever
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Cross-Origin-Resource-Policy': 'cross-origin',
  });
  res.send(photo.data.buffer ? Buffer.from(photo.data.buffer) : photo.data);
});
