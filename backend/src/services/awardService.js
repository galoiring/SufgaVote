import config from '../config/environment.js';
import { AwardVote, Sufgania, Settings } from '../models/index.js';
import { ApiError } from '../utils/errorHandler.js';
import { serializeEntry } from './entryService.js';

/** Joke awards. Titles live in the frontend dictionaries, keyed by these ids. */
export const AWARD_KEYS = ['explosive', 'boldest', 'grandma', 'crime', 'tooPretty'];

export const getMyPicks = async (couple) => {
  const votes = await AwardVote.find({ voterCoupleId: couple._id, season: config.season }).lean();
  return Object.fromEntries(votes.map((v) => [v.award, v.sufganiaId.toString()]));
};

/** Replaces this couple's picks. `picks` maps award key -> entry id (null/'' clears it). */
export const savePicks = async (couple, picks) => {
  const settings = await Settings.getInstance();
  if (!settings.isVotingOpen()) throw new ApiError(403, 'Voting is closed', [], 'VOTING_CLOSED');
  if (!picks || typeof picks !== 'object') throw new ApiError(400, 'Picks are required', [], 'VALIDATION');

  const entries = await Sufgania.find({ season: config.season, coupleId: { $ne: couple._id } }).select('_id');
  const valid = new Set(entries.map((e) => e._id.toString()));

  for (const [award, id] of Object.entries(picks)) {
    if (!AWARD_KEYS.includes(award)) throw new ApiError(400, 'Unknown award', [], 'VALIDATION');
    if (id && !valid.has(String(id))) throw new ApiError(400, 'You cannot pick that entry', [], 'VALIDATION');
  }

  const ops = Object.entries(picks).map(([award, id]) => (id
    ? {
      updateOne: {
        filter: { season: config.season, voterCoupleId: couple._id, award },
        update: { $set: { sufganiaId: id } },
        upsert: true,
      },
    }
    : { deleteOne: { filter: { season: config.season, voterCoupleId: couple._id, award } } }));
  if (ops.length) await AwardVote.bulkWrite(ops);
};

/** Tally per award. Ties share the win. */
export const tallyAwards = async () => {
  const [votes, entries] = await Promise.all([
    AwardVote.find({ season: config.season }).lean(),
    Sufgania.find({ season: config.season }).populate('couple'),
  ]);
  const byId = new Map(entries.map((e) => [e._id.toString(), e]));
  return AWARD_KEYS.map((key) => {
    const counts = new Map();
    for (const v of votes) if (v.award === key) counts.set(v.sufganiaId.toString(), (counts.get(v.sufganiaId.toString()) || 0) + 1);
    const ranked = [...counts.entries()]
      .map(([id, n]) => ({ entry: byId.get(id), votes: n }))
      .filter((r) => r.entry)
      .sort((a, b) => b.votes - a.votes)
      .map((r) => ({ ...serializeEntry(r.entry, { withCouple: true }), votes: r.votes }));
    const top = ranked[0]?.votes || 0;
    return { key, totalVotes: ranked.reduce((s, r) => s + r.votes, 0), winners: ranked.filter((r) => r.votes === top && top > 0), ranked };
  });
};
