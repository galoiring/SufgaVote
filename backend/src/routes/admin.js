import express from 'express';
import {
  getEntries, createAdminEntry, updateAdminEntry, uploadAdminPhoto, deleteAdminEntry,
  regenerateCode, shuffleNumbers, getResults, getComments, getSettings, updateSettings, getActivities,
} from '../controllers/adminController.js';
import { listTrashTalk, deleteTrashTalk } from '../controllers/trashTalkController.js';
import { getAdminAwards } from '../controllers/awardsController.js';
import { verifyToken, isAdmin } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = express.Router();

router.use(verifyToken, isAdmin);

router.get('/entries', getEntries);
router.post('/entries', upload.single('photo'), createAdminEntry);
router.post('/entries/shuffle-numbers', shuffleNumbers);
router.put('/entries/:id', updateAdminEntry);
router.delete('/entries/:id', deleteAdminEntry);
router.post('/entries/:id/photo', upload.single('photo'), uploadAdminPhoto);
router.post('/entries/:id/regenerate-code', regenerateCode);

router.get('/results', getResults);
router.get('/comments', getComments);
router.get('/settings', getSettings);
router.put('/settings', updateSettings);
router.get('/activities', getActivities);
router.get('/awards', getAdminAwards);
router.get('/trash-talk', listTrashTalk);
router.delete('/trash-talk/:id', deleteTrashTalk);

// Unknown admin paths must 404 here, not fall through to the couple routes (which would answer 403)
router.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

export default router;
