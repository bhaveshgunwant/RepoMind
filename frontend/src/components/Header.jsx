import { BrainCircuit } from 'lucide-react';

export function Header() {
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
    </header>
  );
}
