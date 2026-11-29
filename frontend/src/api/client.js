const rawBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const API_BASE = rawBase
  ? rawBase.endsWith('/api')
    ? rawBase
    : `${rawBase}/api`
  : '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok || payload.success === false) {
    throw new Error(payload.message || `Request failed (${res.status})`);
  }
  return payload.data;
}

export const api = {
  health: () => request('/health'),
  fetchBranches: (repoUrl, githubToken) =>
    request('/repos/branches', {
      method: 'POST',
      body: JSON.stringify({ repoUrl, githubToken: githubToken || undefined }),
    }),
  analyzeRepo: (repoUrl, branch, githubToken) =>
    request('/repos/analyze', {
      method: 'POST',
      body: JSON.stringify({ repoUrl, branch, githubToken: githubToken || undefined }),
    }),
  getHistory: () => request('/repos/history'),
  getAnalysis: (analysisId) => request(`/repos/${analysisId}`),
  getChatHistory: (analysisId) => request(`/chat/${analysisId}`),
  askQuestion: (analysisId, question) =>
    request(`/chat/${analysisId}`, {
      method: 'POST',
      body: JSON.stringify({ question }),
    }),
  clearChat: (analysisId) =>
    request(`/chat/${analysisId}`, { method: 'DELETE' }),
  generateReadme: (analysisId) =>
    request(`/docs/${analysisId}/readme`, { method: 'POST' }),
  generateContext: (analysisId, notes) =>
    request(`/docs/${analysisId}/context`, {
      method: 'POST',
      body: JSON.stringify(notes || {}),
    }),
};
