import { useEffect, useState } from 'react';
import { AlertCircle, BookOpen, LayoutDashboard, MessageSquareCode } from 'lucide-react';
import { api } from './api/client.js';
import { Header } from './components/Header.jsx';
import { RepoInputBar } from './components/RepoInputBar.jsx';
import { HistorySidebar } from './components/HistorySidebar.jsx';
import { RepoOverview } from './components/RepoOverview.jsx';
import { QAChatPanel } from './components/QAChatPanel.jsx';
import { DocsPanel } from './components/DocsPanel.jsx';

export default function App() {
  const [dbMode, setDbMode] = useState('local-json-fallback');
  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [history, setHistory] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [messages, setMessages] = useState([]);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'qa' | 'docs'

  const [readmeContent, setReadmeContent] = useState('');
  const [contextContent, setContextContent] = useState('');

  const [loadingBranches, setLoadingBranches] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [asking, setAsking] = useState(false);
  const [generatingReadme, setGeneratingReadme] = useState(false);
  const [generatingContext, setGeneratingContext] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.health().then((d) => setDbMode(d.database)).catch(() => {});
    refreshHistory();
  }, []);

  const refreshHistory = async () => {
    try {
      const items = await api.getHistory();
      setHistory(items);
    } catch {
      // ignore initial history load error
    }
  };

  const handleFetchBranches = async (repoUrl, githubToken) => {
    setError('');
    setLoadingBranches(true);
    try {
      const data = await api.fetchBranches(repoUrl, githubToken);
      setBranches(data.branches || []);
      setSelectedBranch(data.defaultBranch || data.branches?.[0]?.name || 'main');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingBranches(false);
    }
  };

  const handleAnalyze = async (repoUrl, branch, githubToken) => {
    setError('');
    setAnalyzing(true);
    try {
      const result = await api.analyzeRepo(repoUrl, branch || undefined, githubToken);
      setAnalysis(result);
      setReadmeContent(result.generatedReadme || '');
      setContextContent(result.generatedContext || '');
      const chat = await api.getChatHistory(result.analysisId);
      setMessages(chat);
      setActiveTab('overview');
      await refreshHistory();
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSelectHistory = async (analysisId) => {
    setError('');
    try {
      const [result, chat] = await Promise.all([
        api.getAnalysis(analysisId),
        api.getChatHistory(analysisId),
      ]);
      setAnalysis(result);
      setReadmeContent(result.generatedReadme || '');
      setContextContent(result.generatedContext || '');
      setMessages(chat);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAsk = async (question) => {
    if (!analysis) return;
    setError('');
    setAsking(true);
    try {
      const res = await api.askQuestion(analysis.analysisId, question);
      setMessages(res.messages);
    } catch (err) {
      setError(err.message);
    } finally {
      setAsking(false);
    }
  };

  const handleClearChat = async () => {
    if (!analysis) return;
    await api.clearChat(analysis.analysisId);
    setMessages([]);
  };

  const handleGenerateReadme = async () => {
    if (!analysis) return;
    setError('');
    setGeneratingReadme(true);
    try {
      const res = await api.generateReadme(analysis.analysisId);
      setReadmeContent(res.content);
    } catch (err) {
      setError(err.message);
    } finally {
      setGeneratingReadme(false);
    }
  };

  const handleGenerateContext = async (notes) => {
    if (!analysis) return;
    setError('');
    setGeneratingContext(true);
    try {
      const res = await api.generateContext(analysis.analysisId, notes);
      setContextContent(res.content);
    } catch (err) {
      setError(err.message);
    } finally {
      setGeneratingContext(false);
    }
  };

  return (
    <div className="app-shell">
      <Header dbMode={dbMode} />

      <main className="main-container">
        <RepoInputBar
          onFetchBranches={handleFetchBranches}
          onAnalyze={handleAnalyze}
          branches={branches}
          selectedBranch={selectedBranch}
          onSelectBranch={setSelectedBranch}
          loadingBranches={loadingBranches}
          analyzing={analyzing}
        />

        {error && (
          <div className="error-banner" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <div className="workspace-grid">
          <HistorySidebar
            history={history}
            activeId={analysis?.analysisId}
            onSelect={handleSelectHistory}
          />

          <section className="workspace-content">
            {!analysis ? (
              <div className="card welcome-card">
                <h2>Analyze Any GitHub Repository in Seconds</h2>
                <p>
                  Enter a GitHub repository URL above, choose a branch, and let RepoMind build a
                  structured codebase knowledge base powered by Google Gemini.
                </p>
                <div className="feature-pills">
                  <span>1. Repository &amp; Architecture Analysis</span>
                  <span>2. Interactive Codebase Q&amp;A</span>
                  <span>3. README.md &amp; Persistent context.md</span>
                </div>
              </div>
            ) : (
              <>
                <div className="workspace-tabs">
                  <button
                    type="button"
                    className={`nav-tab ${activeTab === 'overview' ? 'active' : ''}`}
                    onClick={() => setActiveTab('overview')}
                  >
                    <LayoutDashboard size={16} />
                    Overview &amp; Architecture
                  </button>
                  <button
                    type="button"
                    className={`nav-tab ${activeTab === 'qa' ? 'active' : ''}`}
                    onClick={() => setActiveTab('qa')}
                  >
                    <MessageSquareCode size={16} />
                    Interactive Q&amp;A ({messages.length})
                  </button>
                  <button
                    type="button"
                    className={`nav-tab ${activeTab === 'docs' ? 'active' : ''}`}
                    onClick={() => setActiveTab('docs')}
                  >
                    <BookOpen size={16} />
                    README &amp; context.md
                  </button>
                </div>

                {activeTab === 'overview' && <RepoOverview analysis={analysis} />}
                {activeTab === 'qa' && (
                  <QAChatPanel
                    messages={messages}
                    onAsk={handleAsk}
                    onClear={handleClearChat}
                    asking={asking}
                  />
                )}
                {activeTab === 'docs' && (
                  <DocsPanel
                    readmeContent={readmeContent}
                    contextContent={contextContent}
                    onGenerateReadme={handleGenerateReadme}
                    onGenerateContext={handleGenerateContext}
                    onUpdateReadme={setReadmeContent}
                    onUpdateContext={setContextContent}
                    generatingReadme={generatingReadme}
                    generatingContext={generatingContext}
                  />
                )}
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
