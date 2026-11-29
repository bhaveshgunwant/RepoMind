import { Router } from 'express';
import { getChatHistory, askQuestion, clearChat } from '../controllers/chat.controller.js';
import { requireFields } from '../middlewares/validate.js';

const router = Router();

router.get('/:analysisId', getChatHistory);
router.post('/:analysisId', requireFields(['question']), askQuestion);
router.delete('/:analysisId', clearChat);

export default router;
