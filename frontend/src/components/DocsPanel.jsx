import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Check, Copy, Download, Eye, FileText, Loader2, Pencil, Sparkles } from 'lucide-react';
import { downloadMarkdown } from '../utils/download.js';

export function DocsPanel({
  readmeContent,
  contextContent,
  onGenerateReadme,
  onGenerateContext,
  onUpdateReadme,
  onUpdateContext,
  generatingReadme,
  generatingContext,
}) {
  const [activeDoc, setActiveDoc] = useState('readme'); // 'readme' | 'context'
  const [viewMode, setViewMode] = useState('preview'); // 'preview' | 'edit'
  const [copied, setCopied] = useState(false);

  // Developer notes for context.md
  const [completedWork, setCompletedWork] = useState('');
  const [pendingTasks, setPendingTasks] = useState('');
  const [technicalDecisions, setTechnicalDecisions] = useState('');

  const isReadme = activeDoc === 'readme';
  const currentContent = isReadme ? readmeContent : contextContent;
  const filename = isReadme ? 'README.md' : 'context.md';
  const isGenerating = isReadme ? generatingReadme : generatingContext;

  const handleCopy = async () => {
    if (!currentContent) return;
    await navigator.clipboard.writeText(currentContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="docs-layout">
      <div className="docs-toolbar card">
        <div className="doc-tabs">
          <button
            type="button"
            className={`tab-btn ${isReadme ? 'active' : ''}`}
            onClick={() => setActiveDoc('readme')}
          >
            <FileText size={15} />
            README.md
          </button>
          <button
            type="button"
            className={`tab-btn ${!isReadme ? 'active' : ''}`}
            onClick={() => setActiveDoc('context')}
          >
            <FileText size={15} />
            context.md
          </button>
        </div>

        <div className="doc-actions">
          <div className="mode-toggle">
            <button
              type="button"
              className={`toggle-btn ${viewMode === 'preview' ? 'active' : ''}`}
              onClick={() => setViewMode('preview')}
            >
              <Eye size={14} /> Preview
            </button>
            <button
              type="button"
              className={`toggle-btn ${viewMode === 'edit' ? 'active' : ''}`}
              onClick={() => setViewMode('edit')}
            >
              <Pencil size={14} /> Edit
            </button>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleCopy}
            disabled={!currentContent}
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? 'Copied' : 'Copy'}
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => downloadMarkdown(filename, currentContent)}
            disabled={!currentContent}
          >
            <Download size={15} />
            Download {filename}
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              isReadme
                ? onGenerateReadme()
                : onGenerateContext({ completedWork, pendingTasks, technicalDecisions })
            }
            disabled={isGenerating}
          >
            {isGenerating ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
            {isGenerating ? 'Generating...' : `Generate ${filename}`}
          </button>
        </div>
      </div>

      {!isReadme && (
        <div className="card context-notes-card">
          <h3>Developer Progress &amp; Decision Notes (Optional)</h3>
          <p className="empty-hint">
            Add context that repository code alone cannot reveal before generating <code>context.md</code>.
          </p>
          <div className="notes-grid">
            <div className="input-group">
              <label>Completed Work</label>
              <textarea
                rows={2}
                placeholder="e.g. Implemented JWT auth middleware and user routes..."
                value={completedWork}
                onChange={(e) => setCompletedWork(e.target.value)}
              />
            </div>
            <div className="input-group">
              <label>Pending Tasks</label>
              <textarea
                rows={2}
                placeholder="e.g. Add rate limiting and integration tests..."
                value={pendingTasks}
                onChange={(e) => setPendingTasks(e.target.value)}
              />
            </div>
            <div className="input-group">
              <label>Technical Decisions</label>
              <textarea
                rows={2}
                placeholder="e.g. Chose Mongoose + JSON fallback for local dev..."
                value={technicalDecisions}
                onChange={(e) => setTechnicalDecisions(e.target.value)}
              />
            </div>
          </div>
        </div>
      )}

      <div className="card doc-viewer">
        {!currentContent ? (
          <div className="doc-empty">
            <FileText size={32} className="empty-icon" />
            <p>
              No <code>{filename}</code> generated yet. Click{' '}
              <strong>Generate {filename}</strong> above to create it with Gemini.
            </p>
          </div>
        ) : viewMode === 'preview' ? (
          <div className="markdown-body">
            <ReactMarkdown>{currentContent}</ReactMarkdown>
          </div>
        ) : (
          <textarea
            className="doc-editor"
            value={currentContent}
            onChange={(e) =>
              isReadme ? onUpdateReadme(e.target.value) : onUpdateContext(e.target.value)
            }
          />
        )}
      </div>
    </div>
  );
}
