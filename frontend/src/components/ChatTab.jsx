import { useState, useEffect, useRef } from 'react'
import { API_URL, formatTime, Spinner } from '../utils.jsx'

const SUGGESTED = [
  'How do I optimize a Dockerfile for production?',
  'Explain Kubernetes pod scheduling',
  'What causes OOMKilled in containers?',
  'Best practices for GitHub Actions CI/CD',
  'How to set up Docker health checks?',
  'Debug a container that keeps restarting',
]

export default function ChatTab({ token }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sessionId] = useState(() => `session-${Date.now()}`)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const sendMessage = async (text) => {
    const query = text || input.trim()
    if (!query || loading) return
    setMessages(prev => [...prev, { role: 'user', text: query, time: new Date() }])
    setInput(''); setLoading(true)
    try {
      const res = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ query, session_id: sessionId, use_rag: true }),
      })
      const data = await res.json()
      const text_ = data.response || data.detail || 'No response.'
      setMessages(prev => [...prev, { role: 'ai', text: text_, time: new Date(), sources: data.sources }])
    } catch {
      setMessages(prev => [...prev, { role: 'ai', text: '⚠️ Backend unreachable. Is the server running?', time: new Date() }])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() }
  }

  return (
    <div className="card chat-container">
      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🤖</div>
            <h3>AI DevOps Assistant</h3>
            <p>Ask anything about Docker, Kubernetes, CI/CD, logs, or cloud infrastructure.</p>
            <div className="suggested-prompts">
              {SUGGESTED.map(s => (
                <button key={s} className="suggest-chip" onClick={() => sendMessage(s)}>{s}</button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, i) => (
            <div key={i} className={`message ${msg.role}`}>
              <div className={`msg-avatar ${msg.role === 'ai' ? 'ai' : 'usr'}`}>
                {msg.role === 'ai' ? '🤖' : '👤'}
              </div>
              <div>
                <div className="msg-bubble">
                  {msg.text.includes('\n') || msg.text.includes('```')
                    ? <pre>{msg.text.replace(/```[\w]*\n?/g, '').replace(/```/g, '')}</pre>
                    : msg.text}
                </div>
                {msg.sources?.length > 0 && (
                  <div style={{ fontSize: 11, color: 'var(--indigo-light)', marginTop: 4, paddingLeft: 4 }}>
                    📚 RAG: {msg.sources.join(', ')}
                  </div>
                )}
                <div className="msg-time">{formatTime(msg.time)}</div>
              </div>
            </div>
          ))
        )}
        {loading && (
          <div className="message ai">
            <div className="msg-avatar ai">🤖</div>
            <div className="typing-indicator">
              <div className="typing-dot" /><div className="typing-dot" /><div className="typing-dot" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      <div className="chat-input-area">
        <textarea ref={inputRef} className="chat-input" rows={1}
          placeholder="Ask a DevOps question… (Shift+Enter for newline)"
          value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKey} />
        <button id="send-chat-btn" className="send-btn" onClick={() => sendMessage()}
          disabled={loading || !input.trim()}>
          {loading ? <Spinner /> : '➤'}
        </button>
      </div>
    </div>
  )
}
