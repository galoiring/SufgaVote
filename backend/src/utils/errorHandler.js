export class ApiError extends Error {
  constructor(statusCode, message, errors = [], code = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.code = code;
    this.name = 'ApiError';
  }
}

export const errorHandler = (err, req, res, next) => {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      code: err.code,
      errors: err.errors,
    });
  }

  // Multer (file upload) errors
  if (err.name === 'MulterError') {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Photo is too large' : err.message;
    return res.status(400).json({ success: false, message, code: 'UPLOAD_ERROR' });
  }

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: Object.values(err.errors).map((e) => ({ field: e.path, message: e.message })),
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: `Invalid ${err.path}` });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {}).filter((k) => k !== 'season')[0];
    return res.status(409).json({
      success: false,
      message: field === 'coupleName' ? 'A couple with this name is already registered' : 'Already exists',
      code: field === 'coupleName' ? 'DUPLICATE_NAME' : 'DUPLICATE',
    });
  }

  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Something went wrong' });
};

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export default { ApiError, errorHandler, asyncHandler };
