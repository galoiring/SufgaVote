import { validationResult } from 'express-validator';
import { ApiError } from '../utils/errorHandler.js';

export const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((err) => ({ field: err.path, message: err.msg }));
    throw new ApiError(400, formatted[0]?.message || 'Validation failed', formatted, 'VALIDATION');
  }
  next();
};

export default handleValidation;
