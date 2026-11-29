import { Router } from 'express';
import {
  fetchBranches,
  analyzeRepository,
  getHistory,
  getAnalysis,
} from '../controllers/repo.controller.js';
import { requireFields } from '../middlewares/validate.js';

const router = Router();

router.post('/branches', requireFields(['repoUrl']), fetchBranches);
router.post('/analyze', requireFields(['repoUrl']), analyzeRepository);
router.get('/history', getHistory);
router.get('/:analysisId', getAnalysis);

export default router;
