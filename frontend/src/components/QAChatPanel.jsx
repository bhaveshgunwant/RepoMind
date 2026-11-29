import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Bot, FileCode2, Loader2, Send, Trash2, User } from 'lucide-react';

const SUGGESTED_QUESTIONS = [
  'Explain the overall architecture and request/data flow of this repository.',
  'What are the main API endpoints or entry points and how are they structured?',
  'Where is the core business logic implemented?',
  'How is configuration, environment variables, or database setup handled?',
];

export function QAChatPanel({ messages, onAsk, onClear, asking }) {
  const [question, setQuestion] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, asking]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!question.trim() || asking) return;
    onAsk(question.trim());
    setQuestion('');
  };

  return (
    <div className="card chat-container">
      <div className="chat-header">
        <div>
          <h3>Interactive Codebase Q&amp;A Assistant</h3>
          <p className="empty-hint">
            Ask natural-language questions grounded in the analysed branch and source files.
          </p>
        </div>
        {messages.length > 0 && (
          <button type="button" className="btn btn-ghost" onClick={onClear} disabled={asking}>
            <Trash2 size={15} />
            Clear Chat
          </button>
        )}
      </div>

      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="chat-empty">
            <Bot size={32} className="empty-icon" />
            <p>Start exploring the codebase. Try one of these prompts:</p>
            <div className="suggested-grid">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  className="suggested-btn"
                  onClick={() => onAsk(q)}
                  disabled={asking}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div key={idx} className={`chat-bubble ${msg.role}`}>
              <div className="bubble-avatar">
                {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
              </div>
              <div className="bubble-body">
                <div className="markdown-body">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
                {msg.referencedFiles?.length > 0 && (
                  <div className="citations">
                    <span>Referenced files:</span>
                    {msg.referencedFiles.map((file) => (
                      <code key={file} className="code-pill">
                        <FileCode2 size={11} /> {file}
                      </code>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))
        )}

        {asking && (
          <div className="chat-bubble assistant">
            <div className="bubble-avatar">
              <Loader2 size={16} className="spin" />
            </div>
            <div className="bubble-body">
              <p className="empty-hint">Analyzing codebase context and composing answer...</p>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={handleSubmit} className="chat-input-bar">
        <input
          type="text"
          placeholder="Ask about modules, API routes, functions, dependencies, or bugs..."
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          disabled={asking}
        />
        <button type="submit" className="btn btn-primary" disabled={!question.trim() || asking}>
          {asking ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
          Ask
        </button>
      </form>
    </div>
  );
}
