import { Router } from 'express';
import { generateReadme, generateContext } from '../controllers/docs.controller.js';

const router = Router();

router.post('/:analysisId/readme', generateReadme);
router.post('/:analysisId/context', generateContext);

export default router;
