import { Couple, Settings, TrashTalk } from '../models/index.js';
import config from '../config/environment.js';
import { ApiError, asyncHandler } from '../utils/errorHandler.js';
import { logActivity } from '../services/activityService.js';

const OPEN_PHASES = ['registration', 'pre-contest', 'voting'];
const HOURLY_LIMIT = 5;

/** Couples that can be roasted, and the roasts this couple received. */
export const getTrashTalk = asyncHandler(async (req, res) => {
  const [settings, couples, received, sent, sentLastHour] = await Promise.all([
    Settings.getInstance(),
    Couple.find({ season: config.season, _id: { $ne: req.couple._id } }).populate('sufgania').sort({ coupleName: 1 }),
    TrashTalk.find({ season: config.season, toCoupleId: req.couple._id }).sort({ createdAt: -1 }).limit(50).populate('fromCoupleId', 'coupleName'),
    TrashTalk.find({ season: config.season, fromCoupleId: req.couple._id }).sort({ createdAt: -1 }).limit(50).populate('toCoupleId', 'coupleName'),
    TrashTalk.countDocuments({ fromCoupleId: req.couple._id, createdAt: { $gt: new Date(Date.now() - 3600_000) } }),
  ]);
  res.json({
    success: true,
    data: {
      open: OPEN_PHASES.includes(settings.phase),
      remaining: Math.max(0, HOURLY_LIMIT - sentLastHour),
      rivals: couples.map((c) => ({
        id: c.id,
        coupleName: c.coupleName,
      })),
      received: received.map((r) => ({
        id: r.id,
        text: r.text,
        from: r.fromCoupleId?.coupleName || null,
        createdAt: r.createdAt,
      })),
      sent: sent.map((r) => ({
        id: r.id,
        text: r.text,
        to: r.toCoupleId?.coupleName || null,
        createdAt: r.createdAt,
      })),
    },
  });
});

export const sendTrashTalk = asyncHandler(async (req, res) => {
  const settings = await Settings.getInstance();
  if (!OPEN_PHASES.includes(settings.phase)) {
    throw new ApiError(403, 'Trash talk is closed', [], 'TRASH_TALK_CLOSED');
  }
  const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
  if (!text || text.length > 140) throw new ApiError(400, 'Write 1-140 characters', [], 'TRASH_TALK_TEXT');

  const target = await Couple.findOne({ _id: req.body.toCoupleId, season: config.season });
  if (!target || target.id === req.couple.id) throw new ApiError(404, 'Pick another couple', [], 'TRASH_TALK_TARGET');

  const sent = await TrashTalk.countDocuments({ fromCoupleId: req.couple._id, createdAt: { $gt: new Date(Date.now() - 3600_000) } });
  if (sent >= HOURLY_LIMIT) throw new ApiError(429, 'Easy, champ. Try again in a bit.', [], 'TRASH_TALK_LIMIT');

  const anonymous = false; // trash talk always shows who sent it
  await TrashTalk.create({ season: config.season, fromCoupleId: req.couple._id, toCoupleId: target._id, text, anonymous });
  await logActivity('trash_talk', req.couple.coupleName, `trash-talked ${target.coupleName}: "${text}"${anonymous ? ' (anonymously)' : ''}`);
  res.status(201).json({ success: true, data: { remaining: HOURLY_LIMIT - sent - 1 } });
});

/* ---- admin ---- */

export const listTrashTalk = asyncHandler(async (req, res) => {
  const rows = await TrashTalk.find({ season: config.season }).sort({ createdAt: -1 }).limit(100)
    .populate('fromCoupleId', 'coupleName').populate('toCoupleId', 'coupleName');
  res.json({
    success: true,
    data: rows.map((r) => ({
      id: r.id, text: r.text, anonymous: r.anonymous, createdAt: r.createdAt,
      from: r.fromCoupleId?.coupleName, to: r.toCoupleId?.coupleName,
    })),
  });
});

export const deleteTrashTalk = asyncHandler(async (req, res) => {
  await TrashTalk.deleteOne({ _id: req.params.id, season: config.season });
  res.json({ success: true });
});
