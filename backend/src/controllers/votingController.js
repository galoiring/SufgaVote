import { Settings } from '../models/index.js';
import { asyncHandler } from '../utils/errorHandler.js';
import { logActivity } from '../services/activityService.js';
import { serializeEntry } from '../services/entryService.js';
import { getVotableEntries, getBallot, submitBallot } from '../services/votingService.js';

/** Blind list of entries (no couple names) plus the couple's saved ballot. */
export const getVotingData = asyncHandler(async (req, res) => {
  const settings = await Settings.getInstance();
  const [entries, ballot] = await Promise.all([
    getVotableEntries(req.couple),
    getBallot(req.couple),
  ]);
  res.json({
    success: true,
    data: {
      phase: settings.phase,
      votingOpen: settings.isVotingOpen(),
      votingEndsAt: settings.votingEndsAt,
      entries: entries.map((e) => serializeEntry(e)),
      ballot,
    },
  });
});

export const postBallot = asyncHandler(async (req, res) => {
  const { firstTime } = await submitBallot(req.couple, req.body);
  await logActivity('vote', req.couple.coupleName, firstTime ? 'submitted their ballot' : 'updated their ballot');
  const ballot = await getBallot(req.couple);
  res.json({ success: true, data: { ballot } });
});
