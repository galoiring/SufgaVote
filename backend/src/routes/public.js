import express from 'express';
import { getStatus, getPhoto } from '../controllers/publicController.js';
import { getPublishedResults } from '../controllers/resultsController.js';

const router = express.Router();

router.get('/status', getStatus);
router.get('/photos/:id', getPhoto);
router.get('/results', getPublishedResults);

export default router;
