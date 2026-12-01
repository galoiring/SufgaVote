import config from '../config/environment.js';
import { Sufgania, Vote, Comment, Couple } from '../models/index.js';
import { CATEGORIES } from '../models/Vote.js';
import { serializeEntry } from './entryService.js';

const round = (n) => Math.round(n * 100) / 100;

/**
 * Normalised scoring: every ballot is worth the same regardless of how many
 * entries the voter ranked. 1st place = 10 points, last place = 0, linear in between.
 * Each category score is the AVERAGE over the votes received, so couples that
 * didn't vote don't gain an advantage. Total = sum of category averages (max 30).
 *
 * Ties are broken by number of 1st-place votes, then by taste score.
 * Entries still tied share the same place.
 */
export const calculateRankings = async ({ includeVoterIds = false } = {}) => {
  const season = config.season;
  const [sufganiot, votes, comments, totalCouples, votedCouples] = await Promise.all([
    Sufgania.find({ season }).populate('couple', '_id coupleName').lean({ virtuals: true }),
    Vote.find({ season }).lean(),
    Comment.find({ season }).lean(),
    Couple.countDocuments({ season }),
    Couple.countDocuments({ season, hasVoted: true }),
  ]);

  // Fallback for votes without outOf: count per voter/category
  const ballotSize = new Map();
  for (const v of votes) {
    const key = `${v.voterCoupleId}:${v.category}`;
    ballotSize.set(key, (ballotSize.get(key) || 0) + 1);
  }

  const bySufgania = new Map(sufganiot.map((s) => [s._id.toString(), {
    sums: { taste: 0, creativity: 0, presentation: 0 },
    counts: { taste: 0, creativity: 0, presentation: 0 },
    firstPlaces: 0,
    comments: [],
  }]));

  for (const v of votes) {
    const acc = bySufgania.get(v.sufganiaId.toString());
    if (!acc) continue;
    const outOf = v.outOf || ballotSize.get(`${v.voterCoupleId}:${v.category}`) || 1;
    const points = outOf > 1 ? (10 * (outOf - v.rank)) / (outOf - 1) : 10;
    acc.sums[v.category] += Math.max(0, points);
    acc.counts[v.category] += 1;
    if (v.rank === 1) acc.firstPlaces += 1;
  }

  for (const c of comments) {
    const acc = bySufgania.get(c.sufganiaId.toString());
    if (!acc) continue;
    acc.comments.push(includeVoterIds
      ? { text: c.commentText, voterCoupleId: c.voterCoupleId.toString() }
      : { text: c.commentText });
  }

  const results = sufganiot.map((s) => {
    const acc = bySufgania.get(s._id.toString());
    const scores = {};
    for (const cat of CATEGORIES) {
      scores[cat] = acc.counts[cat] ? round(acc.sums[cat] / acc.counts[cat]) : 0;
    }
    scores.total = round(scores.taste + scores.creativity + scores.presentation);
    return {
      ...serializeEntry(s, { withCouple: true }),
      scores,
      voteCounts: acc.counts,
      voters: Math.max(...CATEGORIES.map((c) => acc.counts[c])),
      firstPlaces: acc.firstPlaces,
      comments: acc.comments,
    };
  });

  const compare = (a, b) =>
    b.scores.total - a.scores.total
    || b.firstPlaces - a.firstPlaces
    || b.scores.taste - a.scores.taste;

  results.sort(compare);
  results.forEach((r, i) => {
    const prev = results[i - 1];
    const tied = prev && prev.scores.total === r.scores.total && prev.firstPlaces === r.firstPlaces
      && prev.scores.taste === r.scores.taste;
    r.rank = tied ? prev.rank : i + 1;
  });

  const categoryWinners = {};
  for (const cat of CATEGORIES) {
    const sorted = [...results].sort((a, b) => b.scores[cat] - a.scores[cat]);
    const top = sorted[0]?.scores[cat] || 0;
    categoryWinners[cat] = top > 0 ? sorted.filter((r) => r.scores[cat] === top).map((r) => r.id) : [];
  }

  return {
    rankings: results,
    categoryWinners,
    statistics: {
      totalCouples,
      votedCouples,
      votingPercentage: totalCouples ? Math.round((votedCouples / totalCouples) * 100) : 0,
    },
  };
};

export default { calculateRankings };
