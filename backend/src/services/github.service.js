import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const GITHUB_API_BASE = 'https://api.github.com';

function buildHeaders(token) {
  const effectiveToken = token || env.githubToken;
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'RepoMind-App',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (effectiveToken) {
    headers.Authorization = `Bearer ${effectiveToken}`;
  }
  return headers;
}

async function githubFetch(path, token) {
  const response = await fetch(`${GITHUB_API_BASE}${path}`, {
    headers: buildHeaders(token),
  });

  if (!response.ok) {
    let message = `GitHub API error (${response.status})`;
    try {
      const body = await response.json();
      if (body?.message) message = body.message;
    } catch {
      // ignore json parse errors
    }

    if (response.status === 404) {
      throw new ApiError(404, 'Repository or branch not found. If it is private, provide a GitHub token.');
    }
    if (response.status === 401 || response.status === 403) {
      throw new ApiError(
        response.status,
        `GitHub API access denied or rate-limited: ${message}. Consider providing a GitHub Personal Access Token.`
      );
    }
    throw new ApiError(response.status, message);
  }

  return response.json();
}

export async function getRepoMetadata(owner, repo, token) {
  const data = await githubFetch(`/repos/${owner}/${repo}`, token);
  return {
    name: data.name,
    fullName: data.full_name,
    description: data.description || '',
    stars: data.stargazers_count || 0,
    forks: data.forks_count || 0,
    defaultBranch: data.default_branch || 'main',
    language: data.language || 'Unknown',
    topics: Array.isArray(data.topics) ? data.topics : [],
    license: data.license?.spdx_id || data.license?.name || 'None',
    isPrivate: Boolean(data.private),
    updatedAt: data.updated_at,
  };
}

export async function listRepoBranches(owner, repo, token) {
  const branches = await githubFetch(`/repos/${owner}/${repo}/branches?per_page=100`, token);
  return branches.map((b) => ({
    name: b.name,
    protected: Boolean(b.protected),
  }));
}

export async function getRepoTree(owner, repo, branch, token) {
  const encodedBranch = encodeURIComponent(branch);
  const data = await githubFetch(
    `/repos/${owner}/${repo}/git/trees/${encodedBranch}?recursive=1`,
    token
  );

  const items = Array.isArray(data.tree) ? data.tree : [];
  return {
    truncated: Boolean(data.truncated),
    items: items.map((item) => ({
      path: item.path,
      type: item.type, // 'blob' or 'tree'
      size: item.size || 0,
    })),
  };
}

export async function getFileContent(owner, repo, path, branch, token) {
  const encodedPath = path.split('/').map(encodeURIComponent).join('/');
  const encodedBranch = encodeURIComponent(branch);
  const data = await githubFetch(
    `/repos/${owner}/${repo}/contents/${encodedPath}?ref=${encodedBranch}`,
    token
  );

  if (Array.isArray(data) || data.type !== 'file') {
    return null;
  }

  if (data.encoding === 'base64' && data.content) {
    return Buffer.from(data.content, 'base64').toString('utf8');
  }

  return null;
}
