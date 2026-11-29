import { BrainCircuit, Database, Github } from 'lucide-react';

export function Header({ dbMode }) {
  return (
    <header className="header">
      <div className="header-brand">
        <div className="brand-icon">
          <BrainCircuit size={22} />
        </div>
        <div>
          <h1>RepoMind</h1>
          <p>Repository Intelligence, Codebase Q&amp;A &amp; Context Manager</p>
        </div>
      </div>

      <div className="header-badges">
        <span className="badge badge-muted">
          <Database size={13} />
          {dbMode === 'mongodb' ? 'MongoDB Connected' : 'Local Store Active'}
        </span>
        <a
          className="badge badge-link"
          href="https://github.com"
          target="_blank"
          rel="noreferrer"
        >
          <Github size={13} />
          GitHub REST API
        </a>
      </div>
    </header>
  );
}
