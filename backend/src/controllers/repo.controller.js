import crypto from 'node:crypto';
import { parseGitHubUrl } from '../utils/githubUrl.js';
import { ApiError } from '../utils/ApiError.js';
import { getRepoMetadata, listRepoBranches, getRepoTree } from '../services/github.service.js';
import { collectAndStructureRepo } from '../services/analyzer.service.js';
import { summarizeArchitecture } from '../services/gemini.service.js';
import { saveAnalysis, getAnalysisById, listAnalyses } from '../services/store.service.js';

export async function fetchBranches(req, res, next) {
  try {
    const { repoUrl, githubToken } = req.body;
    const { owner, repo, url } = parseGitHubUrl(repoUrl);

    const [metadata, branches] = await Promise.all([
      getRepoMetadata(owner, repo, githubToken),
      listRepoBranches(owner, repo, githubToken),
    ]);

    res.json({
      success: true,
      data: {
        owner,
        repo,
        repoUrl: url,
        defaultBranch: metadata.defaultBranch,
        metadata,
        branches,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function analyzeRepository(req, res, next) {
  try {
    const { repoUrl, branch, githubToken } = req.body;
    const { owner, repo, url } = parseGitHubUrl(repoUrl);

    const metadata = await getRepoMetadata(owner, repo, githubToken);
    const targetBranch = branch || metadata.defaultBranch;

    const tree = await getRepoTree(owner, repo, targetBranch, githubToken);
    const structured = await collectAndStructureRepo({
      owner,
      repo,
      branch: targetBranch,
      metadata,
      tree,
      token: githubToken,
    });

    const draftAnalysis = {
      analysisId: crypto.createHash('sha1').update(`${owner}/${repo}@${targetBranch}`).digest('hex').slice(0, 12),
      owner,
      repo,
      repoUrl: url,
      branch: targetBranch,
      metadata,
      ...structured,
    };

    const architectureSummary = await summarizeArchitecture(draftAnalysis);
    const existing = await getAnalysisById(draftAnalysis.analysisId);

    const saved = await saveAnalysis({
      ...draftAnalysis,
      architectureSummary,
      generatedReadme: existing?.generatedReadme || '',
      generatedContext: existing?.generatedContext || '',
    });

    res.json({
      success: true,
      data: saved,
    });
  } catch (err) {
    next(err);
  }
}

export async function getHistory(_req, res, next) {
  try {
    const items = await listAnalyses(20);
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
}

export async function getAnalysis(req, res, next) {
  try {
    const analysis = await getAnalysisById(req.params.analysisId);
    if (!analysis) {
      throw new ApiError(404, 'Repository analysis not found.');
    }
    res.json({ success: true, data: analysis });
  } catch (err) {
    next(err);
  }
}
