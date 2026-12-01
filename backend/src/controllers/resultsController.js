import { Settings } from '../models/index.js';
import { ApiError, asyncHandler } from '../utils/errorHandler.js';
import { calculateRankings } from '../services/rankingService.js';

export const getPublishedResults = asyncHandler(async (req, res) => {
  const settings = await Settings.getInstance();
  if (settings.phase !== 'results') {
    throw new ApiError(403, 'Results have not been published yet', [], 'NOT_PUBLISHED');
  }
  const { rankings, categoryWinners, statistics } = await calculateRankings();
  res.json({ success: true, data: { rankings, categoryWinners, statistics } });
});
