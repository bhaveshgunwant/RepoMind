import { useState } from 'react';
import { GitBranch, KeyRound, Loader2, Search, Sparkles } from 'lucide-react';

export function RepoInputBar({
  onFetchBranches,
  onAnalyze,
  branches,
  selectedBranch,
  onSelectBranch,
  loadingBranches,
  analyzing,
}) {
  const [repoUrl, setRepoUrl] = useState('');
  const [githubToken, setGithubToken] = useState('');
  const [showToken, setShowToken] = useState(false);

  const handleLoadBranches = (e) => {
    e.preventDefault();
    if (!repoUrl.trim()) return;
    onFetchBranches(repoUrl.trim(), githubToken.trim());
  };

  return (
    <section className="card repo-input-card">
      <form onSubmit={handleLoadBranches} className="repo-form">
        <div className="input-group flex-1">
          <label htmlFor="repoUrl">GitHub Repository URL or owner/repo</label>
          <div className="input-with-icon">
            <Search size={16} />
            <input
              id="repoUrl"
              type="text"
              placeholder="e.g. https://github.com/expressjs/express or vercel/next.js"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              disabled={loadingBranches || analyzing}
            />
          </div>
        </div>

        <div className="input-group branch-group">
          <label htmlFor="branchSelect">Branch</label>
          <div className="input-with-icon">
            <GitBranch size={16} />
            <select
              id="branchSelect"
              value={selectedBranch}
              onChange={(e) => onSelectBranch(e.target.value)}
              disabled={branches.length === 0 || analyzing}
            >
              {branches.length === 0 ? (
                <option value="">Load branches first</option>
              ) : (
                branches.map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.name}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-secondary"
            disabled={!repoUrl.trim() || loadingBranches || analyzing}
          >
            {loadingBranches ? <Loader2 size={16} className="spin" /> : <GitBranch size={16} />}
            Fetch Branches
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onAnalyze(repoUrl.trim(), selectedBranch, githubToken.trim())}
            disabled={!repoUrl.trim() || analyzing || loadingBranches}
          >
            {analyzing ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
            {analyzing ? 'Analyzing...' : 'Analyze Repo'}
          </button>
        </div>
      </form>

      <div className="token-row">
        <button
          type="button"
          className="link-btn"
          onClick={() => setShowToken((prev) => !prev)}
        >
          <KeyRound size={13} />
          {showToken ? 'Hide GitHub Token' : 'Private repo or higher rate limit? Add GitHub Token (optional)'}
        </button>

        {showToken && (
          <input
            type="password"
            className="token-input"
            placeholder="ghp_... (stored in memory for this session only)"
            value={githubToken}
            onChange={(e) => setGithubToken(e.target.value)}
          />
        )}
      </div>
    </section>
  );
}
