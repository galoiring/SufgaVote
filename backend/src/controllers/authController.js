import crypto from 'crypto';
import config from '../config/environment.js';
import { Couple, Sufgania } from '../models/index.js';
import { ApiError, asyncHandler } from '../utils/errorHandler.js';
import { signAdminToken, signCoupleToken } from '../middleware/auth.js';
import { serializeMe } from '../services/entryService.js';

const safeEqual = (a, b) => {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
};

export const adminLogin = asyncHandler(async (req, res) => {
  const { password } = req.body;
  if (!password || !safeEqual(password, config.admin.password)) {
    throw new ApiError(401, 'Wrong password', [], 'BAD_CREDENTIALS');
  }
  res.json({ success: true, token: signAdminToken(), user: { role: 'admin' } });
});

export const coupleLogin = asyncHandler(async (req, res) => {
  const code = String(req.body.loginCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const couple = code && await Couple.findOne({ loginCode: code, season: config.season });
  if (!couple) {
    throw new ApiError(401, 'This code was not found. Check it and try again.', [], 'BAD_CODE');
  }
  const sufgania = await Sufgania.findOne({ coupleId: couple._id });
  res.json({ success: true, token: signCoupleToken(couple), user: serializeMe(couple, sufgania) });
});
