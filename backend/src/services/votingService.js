import config from '../config/environment.js';
import { Vote, Sufgania, Comment, Settings } from '../models/index.js';
import { CATEGORIES } from '../models/Vote.js';
import { ApiError } from '../utils/errorHandler.js';

/** All entries a couple may vote for (everything except their own). */
export const getVotableEntries = async (couple) => {
  return Sufgania.find({ season: config.season, coupleId: { $ne: couple._id } })
    .sort({ entryNumber: 1, name: 1 });
};

export const getBallot = async (couple) => {
  const [votes, comments] = await Promise.all([
    Vote.find({ voterCoupleId: couple._id, season: config.season }).sort({ rank: 1 }).lean(),
    Comment.find({ voterCoupleId: couple._id, season: config.season }).lean(),
  ]);
  const rankings = Object.fromEntries(CATEGORIES.map((c) => [c, []]));
  for (const v of votes) rankings[v.category].push(v.sufganiaId.toString());
  return {
    submitted: couple.hasVoted,
    rankings,
    comments: Object.fromEntries(comments.map((c) => [c.sufganiaId.toString(), c.commentText])),
  };
};

/**
 * Saves a full ballot: a complete ranking for every category plus optional comments.
 * Every category must rank each votable entry exactly once.
 */
export const submitBallot = async (couple, { rankings, comments = {} }) => {
  const settings = await Settings.getInstance();
  if (!settings.isVotingOpen()) {
    throw new ApiError(403, 'Voting is closed', [], 'VOTING_CLOSED');
  }

  const entries = await getVotableEntries(couple);
  const validIds = new Set(entries.map((e) => e._id.toString()));
  if (validIds.size === 0) throw new ApiError(400, 'There is nothing to vote on yet');

  if (!rankings || typeof rankings !== 'object') {
    throw new ApiError(400, 'Rankings are required', [], 'VALIDATION');
  }

  for (const cat of CATEGORIES) {
    const list = rankings[cat];
    if (!Array.isArray(list)) throw new ApiError(400, `Missing ranking for ${cat}`, [], 'INCOMPLETE');
    const unique = new Set(list.map(String));
    const complete = unique.size === list.length
      && list.length === validIds.size
      && [...unique].every((id) => validIds.has(id));
    if (!complete) {
      throw new ApiError(400, `Ranking for ${cat} must include every entry exactly once`, [], 'INCOMPLETE');
    }
  }

  const outOf = validIds.size;
  const ops = [];
  for (const cat of CATEGORIES) {
    rankings[cat].forEach((sufganiaId, index) => {
      ops.push({
        updateOne: {
          filter: { voterCoupleId: couple._id, sufganiaId, category: cat },
          update: { $set: { rank: index + 1, outOf, season: config.season } },
          upsert: true,
        },
      });
    });
  }
  await Vote.bulkWrite(ops, { ordered: false });
  // Remove votes for entries that no longer exist / aren't on the ballot
  await Vote.deleteMany({ voterCoupleId: couple._id, sufganiaId: { $nin: [...validIds] } });

  // Comments: upsert non-empty, delete cleared ones
  const commentOps = [];
  const toDelete = [];
  for (const [sufganiaId, raw] of Object.entries(comments || {})) {
    if (!validIds.has(sufganiaId)) continue;
    const text = String(raw || '').trim().slice(0, 500);
    if (text) {
      commentOps.push({
        updateOne: {
          filter: { voterCoupleId: couple._id, sufganiaId },
          update: { $set: { commentText: text, season: config.season } },
          upsert: true,
        },
      });
    } else {
      toDelete.push(sufganiaId);
    }
  }
  if (commentOps.length) await Comment.bulkWrite(commentOps, { ordered: false });
  if (toDelete.length) await Comment.deleteMany({ voterCoupleId: couple._id, sufganiaId: { $in: toDelete } });

  const firstTime = !couple.hasVoted;
  couple.hasVoted = true;
  couple.votedAt = new Date();
  await couple.save();

  return { firstTime };
};
