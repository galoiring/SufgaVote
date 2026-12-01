import express from 'express';
import { body } from 'express-validator';
import { register, getMe, updateMe, uploadMyPhoto } from '../controllers/meController.js';
import { getVotingData, postBallot } from '../controllers/votingController.js';
import { getTrashTalk, sendTrashTalk } from '../controllers/trashTalkController.js';
import { getMyAwards, putMyAwards } from '../controllers/awardsController.js';
import { verifyToken, isCouple } from '../middleware/auth.js';
import handleValidation from '../middleware/validation.js';
import upload from '../middleware/upload.js';
import rateLimit from '../middleware/rateLimit.js';

const router = express.Router();

const name = (field, { optional = false } = {}) => {
  const chain = body(field).trim();
  return (optional ? chain.optional() : chain)
    .isLength({ min: 1, max: 40 }).withMessage('Please fill in both names');
};

const entryRules = (optional) => [
  name('partner1', { optional }),
  name('partner2', { optional }),
  // Sufgania name is optional (pre-registration); it can be added later
  body('sufganiaName').optional().trim().isLength({ max: 60 }).withMessage('Sufgania name is too long'),
  body('description').optional().trim().isLength({ max: 280 }).withMessage('Description is too long'),
];

const registerLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 20 });

// Public self-registration (multipart, optional "photo" file)
router.post('/register', registerLimiter, upload.single('photo'), entryRules(false), handleValidation, register);

router.use(verifyToken, isCouple);

router.get('/me', getMe);
router.put('/me', entryRules(true), handleValidation, updateMe);
router.post('/me/photo', upload.single('photo'), uploadMyPhoto);

router.get('/trash-talk', getTrashTalk);
router.post('/trash-talk', sendTrashTalk);

router.get('/awards', getMyAwards);
router.put('/awards', putMyAwards);

router.get('/voting', getVotingData);
router.post('/voting/ballot', postBallot);

export default router;
