import jwt from 'jsonwebtoken';
import config from '../config/environment.js';
import { ApiError } from '../utils/errorHandler.js';
import { Couple } from '../models/index.js';

export const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    throw new ApiError(401, 'Please sign in', [], 'NO_TOKEN');
  }
  try {
    req.user = jwt.verify(token, config.jwt.secret);
  } catch {
    throw new ApiError(401, 'Session expired, please sign in again', [], 'BAD_TOKEN');
  }
  next();
};

export const isAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    throw new ApiError(403, 'Admin access required');
  }
  next();
};

/**
 * Requires a couple token and loads the couple document onto req.couple.
 * Fails if the couple was deleted or belongs to an archived season.
 */
export const isCouple = async (req, res, next) => {
  try {
    if (req.user?.role !== 'couple') {
      throw new ApiError(403, 'Couple access required');
    }
    const couple = await Couple.findOne({ _id: req.user.coupleId, season: config.season });
    if (!couple) {
      throw new ApiError(401, 'Your registration was not found, please sign in again', [], 'COUPLE_GONE');
    }
    req.couple = couple;
    next();
  } catch (err) {
    next(err);
  }
};

export const signCoupleToken = (couple) =>
  jwt.sign(
    { role: 'couple', coupleId: couple._id.toString(), coupleName: couple.coupleName },
    config.jwt.secret,
    { expiresIn: config.jwt.coupleExpiresIn }
  );

export const signAdminToken = () =>
  jwt.sign({ role: 'admin' }, config.jwt.secret, { expiresIn: config.jwt.adminExpiresIn });

export default { verifyToken, isAdmin, isCouple };
