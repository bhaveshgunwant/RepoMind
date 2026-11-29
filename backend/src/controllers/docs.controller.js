import { ApiError } from '../utils/ApiError.js';
import { generateReadmeMarkdown, generateContextMarkdown } from '../services/gemini.service.js';
import { getAnalysisById, saveAnalysis } from '../services/store.service.js';

export async function generateReadme(req, res, next) {
  try {
    const { analysisId } = req.params;
    const analysis = await getAnalysisById(analysisId);
    if (!analysis) {
      throw new ApiError(404, 'Repository analysis not found.');
    }

    const markdown = await generateReadmeMarkdown(analysis);
    await saveAnalysis({ ...analysis, generatedReadme: markdown });

    res.json({
      success: true,
      data: { filename: 'README.md', content: markdown },
    });
  } catch (err) {
    next(err);
  }
}

export async function generateContext(req, res, next) {
  try {
    const { analysisId } = req.params;
    const { completedWork, pendingTasks, technicalDecisions } = req.body || {};
    const analysis = await getAnalysisById(analysisId);
    if (!analysis) {
      throw new ApiError(404, 'Repository analysis not found.');
    }

    const markdown = await generateContextMarkdown(analysis, {
      completedWork,
      pendingTasks,
      technicalDecisions,
    });
    await saveAnalysis({ ...analysis, generatedContext: markdown });

    res.json({
      success: true,
      data: { filename: 'context.md', content: markdown },
    });
  } catch (err) {
    next(err);
  }
}
