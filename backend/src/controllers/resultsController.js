import { Settings } from '../models/index.js';
import { ApiError, asyncHandler } from '../utils/errorHandler.js';
import { calculateRankings } from '../services/rankingService.js';
import { tallyAwards } from '../services/awardService.js';

export const getPublishedResults = asyncHandler(async (req, res) => {
  const settings = await Settings.getInstance();
  if (settings.phase !== 'results') {
    throw new ApiError(403, 'Results have not been published yet', [], 'NOT_PUBLISHED');
  }
  const { rankings, categoryWinners, statistics } = await calculateRankings();
  const awards = (await tallyAwards()).map(({ key, winners, totalVotes }) => ({ key, winners, totalVotes }));
  res.json({ success: true, data: { rankings, categoryWinners, statistics, awards } });
});
