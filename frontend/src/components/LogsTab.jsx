import { useState } from 'react'
import { API_URL, Spinner, ErrorBox } from '../utils.jsx'

const SAMPLE = `2024-01-15 09:23:11 ERROR [auth-service] Connection refused: redis:6379
2024-01-15 09:23:11 FATAL [auth-service] Cannot establish Redis connection after 3 retries
2024-01-15 09:23:12 ERROR [api-gateway] Upstream service auth-service unhealthy
2024-01-15 09:23:12 WARN  [api-gateway] Circuit breaker OPEN for auth-service
2024-01-15 09:23:13 ERROR [user-service] Auth token validation failed: service unavailable`

const SEVERITY_COLOR = { critical: '#ff3333', high: 'var(--red)', medium: 'var(--amber)', low: 'var(--green)', unknown: 'var(--text-muted)' }

export default function LogsTab({ token }) {
  const [logContent, setLogContent] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [activeSource, setActiveSource] = useState('paste') // 'paste' | 'file' | 'docker'
  const [containers, setContainers] = useState([])
  const [containersLoading, setContainersLoading] = useState(false)
  const [selectedContainer, setSelectedContainer] = useState('')

  const headers = { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }

  const analyze = async () => {
    if (!logContent.trim()) { setError('Please provide log content.'); return }
    setError(''); setResult(null); setLoading(true)
    try {
      const res = await fetch(`${API_URL}/logs/analyze`, {
        method: 'POST', headers,
        body: JSON.stringify({ log_content: logContent }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setResult(await res.json())
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  const uploadFile = async (e) => {
    const file = e.target.files[0]; if (!file) return
    setError(''); setResult(null); setLoading(true)
    const form = new FormData(); form.append('file', file)
    try {
      const res = await fetch(`${API_URL}/logs/upload-file`, { method: 'POST', body: form, headers: token ? { Authorization: `Bearer ${token}` } : {} })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setResult(await res.json())
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  const fetchContainers = async () => {
    setContainersLoading(true)
    try {
      const res = await fetch(`${API_URL}/logs/docker/containers`, { headers })
      setContainers(res.ok ? await res.json() : [])
    } catch { setContainers([]) }
    finally { setContainersLoading(false) }
  }

  const analyzeContainer = async () => {
    if (!selectedContainer) return
    setError(''); setResult(null); setLoading(true)
    try {
      const res = await fetch(`${API_URL}/logs/docker/analyze`, {
        method: 'POST', headers,
        body: JSON.stringify({ container_id: selectedContainer, tail: 200 }),
      })
      if (!res.ok) { const d = await res.json(); throw new Error(d.detail) }
      setResult(await res.json())
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  return (
    <div className="split-layout">
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div className="section-header" style={{ marginBottom: 0 }}>
          <h2>📋 Log Analyzer</h2>
          <p>AI-powered root cause analysis with RAG memory</p>
        </div>
        <div className="chip-group">
          {[['paste','✏️ Paste'],['file','📁 File'],['docker','🐳 Docker']].map(([id, label]) => (
            <button key={id} className={`chip ${activeSource===id?'active':''}`} onClick={() => setActiveSource(id)}>{label}</button>
          ))}
        </div>

        {activeSource === 'paste' && <>
          <div className="form-group">
            <div style={{ display:'flex', justifyContent:'space-between' }}>
              <label className="form-label">Log Content</label>
              <button className="btn btn-ghost" style={{ fontSize:11, padding:'3px 10px' }} onClick={() => setLogContent(SAMPLE)}>Load Sample</button>
            </div>
            <textarea id="log-content-input" className="form-textarea" placeholder="Paste your logs here…"
              value={logContent} onChange={e => setLogContent(e.target.value)} style={{ minHeight: 200 }} />
          </div>
          <ErrorBox msg={error} />
          <button id="analyze-log-btn" className="btn btn-primary" onClick={analyze} disabled={loading || !logContent.trim()} style={{ alignSelf:'flex-start' }}>
            {loading ? <><Spinner /> Analyzing…</> : '🔍 Analyze Logs'}
          </button>
        </>}

        {activeSource === 'file' && <>
          <div className="form-group">
            <label className="form-label">Upload Log File (.log / .txt)</label>
            <input type="file" accept=".log,.txt,.out,.err" onChange={uploadFile}
              style={{ color: 'var(--text-dim)', fontSize: 13 }} />
          </div>
          <ErrorBox msg={error} />
          {loading && <div style={{ display:'flex', gap: 8, alignItems:'center', color:'var(--text-muted)', fontSize:13 }}><Spinner /> Analyzing file…</div>}
        </>}

        {activeSource === 'docker' && <>
          <button className="btn btn-ghost" onClick={fetchContainers} disabled={containersLoading}>
            {containersLoading ? <><Spinner /> Loading…</> : '🔄 Refresh Containers'}
          </button>
          {containers.length > 0 && <>
            <div className="form-group">
              <label className="form-label">Select Container</label>
              <select className="form-select" value={selectedContainer} onChange={e => setSelectedContainer(e.target.value)}>
                <option value="">-- choose container --</option>
                {containers.map(c => <option key={c.id} value={c.id}>{c.name} ({c.image})</option>)}
              </select>
            </div>
            <button className="btn btn-primary" onClick={analyzeContainer} disabled={loading || !selectedContainer} style={{ alignSelf:'flex-start' }}>
              {loading ? <><Spinner /> Analyzing…</> : '🐳 Analyze Container Logs'}
            </button>
          </>}
          {containers.length === 0 && !containersLoading && <p style={{ color:'var(--text-muted)', fontSize:13 }}>No running containers found or Docker daemon unavailable.</p>}
          <ErrorBox msg={error} />
        </>}
      </div>

      <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
        {!result && !loading && <div className="card"><div className="code-placeholder"><div className="code-placeholder-icon">🔬</div><span>Analysis results will appear here</span></div></div>}
        {loading && <div className="card"><div className="code-placeholder"><Spinner size={32} /><span>Analyzing with AI…</span></div></div>}
        {result && <>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:4 }}>
            <span style={{ fontSize:13, fontWeight:600 }}>Severity:</span>
            <span style={{ fontSize:12, fontWeight:700, padding:'2px 10px', borderRadius:12, background:'rgba(0,0,0,0.3)', color: SEVERITY_COLOR[result.severity] || 'var(--text-muted)', textTransform:'uppercase' }}>{result.severity}</span>
            {result.detected_issues?.map(i => <span key={i} className="badge badge-indigo" style={{ fontSize:11 }}>{i}</span>)}
          </div>
          {[['📊 Analysis','var(--border)',result.analysis],['🎯 Root Cause','rgba(239,68,68,0.3)',result.root_cause],['💡 Suggested Fix','rgba(16,185,129,0.3)',result.suggested_fix]].map(([title, color, body]) => (
            <div key={title} className="result-card" style={{ borderColor: color }}>
              <div className="result-card-header"><span className="result-card-icon">{title.split(' ')[0]}</span> {title.split(' ').slice(1).join(' ')}</div>
              <div className="result-card-body">{body}</div>
            </div>
          ))}
        </>}
      </div>
    </div>
  )
}
