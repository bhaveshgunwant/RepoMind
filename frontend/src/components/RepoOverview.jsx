import { Box, FileCode2, FolderTree, Layers, Star, GitFork } from 'lucide-react';

export function RepoOverview({ analysis }) {
  if (!analysis) return null;

  const { metadata, techStack, dependencies, treeSummary, architectureSummary, keyFiles } = analysis;

  return (
    <div className="overview-grid">
      <div className="card overview-hero">
        <div className="repo-title-row">
          <div>
            <h2>
              {analysis.owner}/{analysis.repo}
            </h2>
            <p className="repo-desc">{metadata?.description || 'No repository description provided.'}</p>
          </div>
          <div className="repo-stats">
            <span className="stat-pill">
              <Star size={14} /> {metadata?.stars ?? 0}
            </span>
            <span className="stat-pill">
              <GitFork size={14} /> {metadata?.forks ?? 0}
            </span>
            <span className="stat-pill">{treeSummary?.totalFiles ?? 0} files</span>
          </div>
        </div>

        <div className="stack-badges">
          {(techStack || []).map((tech) => (
            <span key={tech} className="tech-badge">
              {tech}
            </span>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card-title">
          <Layers size={16} />
          <h3>Purpose &amp; Architecture</h3>
        </div>
        <p className="body-text">{architectureSummary?.purpose}</p>
        <p className="body-text muted-top">{architectureSummary?.architecture}</p>

        {architectureSummary?.majorComponents?.length > 0 && (
          <div className="sub-section">
            <h4>Major Components</h4>
            <ul className="compact-list">
              {architectureSummary.majorComponents.map((comp, idx) => (
                <li key={idx}>{comp}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-title">
          <Box size={16} />
          <h3>Dependencies &amp; Entry Points</h3>
        </div>
        {architectureSummary?.entryPoints?.length > 0 && (
          <div className="sub-section">
            <h4>Entry Points</h4>
            <div className="pill-wrap">
              {architectureSummary.entryPoints.map((ep) => (
                <code key={ep} className="code-pill">
                  {ep}
                </code>
              ))}
            </div>
          </div>
        )}

        <div className="sub-section">
          <h4>Runtime Dependencies ({dependencies?.runtime?.length || 0})</h4>
          <div className="pill-wrap">
            {(dependencies?.runtime || []).slice(0, 18).map((dep) => (
              <span key={dep} className="dep-pill">
                {dep}
              </span>
            ))}
            {(!dependencies?.runtime || dependencies.runtime.length === 0) && (
              <span className="empty-hint">No runtime dependencies parsed.</span>
            )}
          </div>
        </div>
      </div>

      <div className="card full-span">
        <div className="card-title">
          <FolderTree size={16} />
          <h3>Inspected Key Files ({keyFiles?.length || 0})</h3>
        </div>
        <div className="files-grid">
          {(keyFiles || []).map((file) => (
            <div key={file.path} className="file-chip">
              <FileCode2 size={14} />
              <span>{file.path}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
