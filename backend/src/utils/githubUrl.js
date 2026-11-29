import { ApiError } from './ApiError.js';

/**
 * Parse a GitHub repository URL or "owner/repo" shorthand into { owner, repo }.
 */
export function parseGitHubUrl(input) {
  if (!input || typeof input !== 'string') {
    throw new ApiError(400, 'Repository URL is required.');
  }

  const trimmed = input.trim().replace(/\.git$/, '').replace(/\/+$/, '');

  // Support "owner/repo" shorthand
  if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(trimmed)) {
    const [owner, repo] = trimmed.split('/');
    return { owner, repo, url: `https://github.com/${owner}/${repo}` };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new ApiError(400, 'Invalid GitHub repository URL format.');
  }

  if (!['github.com', 'www.github.com'].includes(parsed.hostname.toLowerCase())) {
    throw new ApiError(400, 'Only GitHub repository URLs (github.com) are supported.');
  }

  const parts = parsed.pathname.split('/').filter(Boolean);
  if (parts.length < 2) {
    throw new ApiError(400, 'GitHub URL must include both owner and repository name.');
  }

  const [owner, repo] = parts;
  return {
    owner,
    repo,
    url: `https://github.com/${owner}/${repo}`,
  };
}
