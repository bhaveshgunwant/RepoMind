import { Clock, FolderGit2, GitBranch } from 'lucide-react';

export function HistorySidebar({ history, activeId, onSelect }) {
  return (
    <aside className="sidebar card">
      <div className="sidebar-header">
        <Clock size={16} />
        <h2>Recent Analyses</h2>
      </div>

      {history.length === 0 ? (
        <p className="empty-hint">
          Analyzed repositories will appear here for instant reload.
        </p>
      ) : (
        <ul className="history-list">
          {history.map((item) => (
            <li key={item.analysisId}>
              <button
                type="button"
                className={`history-item ${activeId === item.analysisId ? 'active' : ''}`}
                onClick={() => onSelect(item.analysisId)}
              >
                <div className="history-title">
                  <FolderGit2 size={14} />
                  <span>
                    {item.owner}/{item.repo}
                  </span>
                </div>
                <div className="history-meta">
                  <span className="branch-pill">
                    <GitBranch size={11} />
                    {item.branch}
                  </span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
