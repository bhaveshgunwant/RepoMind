import { ApiError } from '../utils/ApiError.js';
import { answerCodebaseQuestion } from '../services/gemini.service.js';
import {
  getAnalysisById,
  getChatMessages,
  appendChatMessages,
  clearChatMessages,
} from '../services/store.service.js';

export async function getChatHistory(req, res, next) {
  try {
    const { analysisId } = req.params;
    const analysis = await getAnalysisById(analysisId);
    if (!analysis) {
      throw new ApiError(404, 'Repository analysis not found.');
    }
    const messages = await getChatMessages(analysisId);
    res.json({ success: true, data: messages });
  } catch (err) {
    next(err);
  }
}

export async function askQuestion(req, res, next) {
  try {
    const { analysisId } = req.params;
    const { question } = req.body;

    const analysis = await getAnalysisById(analysisId);
    if (!analysis) {
      throw new ApiError(404, 'Repository analysis not found. Please analyze the repository first.');
    }

    const history = await getChatMessages(analysisId);
    const { answer, referencedFiles } = await answerCodebaseQuestion(analysis, question, history);

    const now = new Date().toISOString();
    const updatedMessages = await appendChatMessages(analysisId, [
      { role: 'user', content: question, referencedFiles: [], createdAt: now },
      { role: 'assistant', content: answer, referencedFiles, createdAt: now },
    ]);

    res.json({
      success: true,
      data: {
        answer,
        referencedFiles,
        messages: updatedMessages,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function clearChat(req, res, next) {
  try {
    const { analysisId } = req.params;
    await clearChatMessages(analysisId);
    res.json({ success: true, data: [] });
  } catch (err) {
    next(err);
  }
}
