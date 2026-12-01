import multer from 'multer';
import config from '../config/environment.js';
import { ApiError } from '../utils/errorHandler.js';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif'];

// Keep files in memory - they are stored in MongoDB, not on disk.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.upload.maxFileSize, files: 1 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) return cb(null, true);
    cb(new ApiError(400, 'Only image files are allowed', [], 'UPLOAD_ERROR'));
  },
});

export default upload;
