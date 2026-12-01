import { Activity } from '../models/index.js';
import config from '../config/environment.js';

export const logActivity = async (type, actor, details = '', metadata = {}) => {
  try {
    await Activity.create({ season: config.season, type, actor, details, metadata });
  } catch (error) {
    console.error('Error logging activity:', error.message);
  }
};

export const getRecentActivities = async (limit = 30) =>
  Activity.find({ season: config.season }).sort({ createdAt: -1 }).limit(limit).lean();

export default { logActivity, getRecentActivities };
