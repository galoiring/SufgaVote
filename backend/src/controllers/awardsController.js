import { Settings } from '../models/index.js';
import { asyncHandler } from '../utils/errorHandler.js';
import { logActivity } from '../services/activityService.js';
import { getVotableEntries } from '../services/votingService.js';
import { serializeEntry } from '../services/entryService.js';
import { AWARD_KEYS, getMyPicks, savePicks, tallyAwards } from '../services/awardService.js';

export const getMyAwards = asyncHandler(async (req, res) => {
  const settings = await Settings.getInstance();
  const [entries, picks] = await Promise.all([getVotableEntries(req.couple), getMyPicks(req.couple)]);
  res.json({
    success: true,
    data: {
      open: settings.isVotingOpen(),
      awards: AWARD_KEYS,
      picks,
      entries: entries.map((e) => serializeEntry(e)),
    },
  });
});

export const putMyAwards = asyncHandler(async (req, res) => {
  const had = Object.keys(await getMyPicks(req.couple)).length > 0;
  await savePicks(req.couple, req.body.picks);
  // The activity feed says that picks happened, never what they were.
  await logActivity('award_picks', req.couple.coupleName, had ? 'updated their award picks' : 'picked their fun awards');
  res.json({ success: true, data: { picks: await getMyPicks(req.couple) } });
});

export const getAdminAwards = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await tallyAwards() });
});
