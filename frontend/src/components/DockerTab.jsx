import { useState } from 'react'
import { API_URL, Spinner, ErrorBox, CodePanel, copyToClipboard } from '../utils.jsx'

const LANGUAGES = ['Python','Node.js','Go','Java','Ruby','PHP','Rust','C#','.NET']
const FRAMEWORKS = {
  Python: ['FastAPI','Django','Flask','None'], 'Node.js': ['Express','NestJS','Next.js','None'],
  Go: ['Gin','Echo','Fiber','None'], Java: ['Spring Boot','Micronaut','Quarkus','None'],
  Ruby: ['Rails','Sinatra','None'], PHP: ['Laravel','Symfony','None'],
  Rust: ['Actix','Axum','None'], 'C#': ['ASP.NET Core','Blazor','None'], '.NET': ['ASP.NET Core','None'],
}

export default function DockerTab({ token }) {
  const [tab, setTab] = useState('generate') // 'generate' | 'optimize'
  const [language, setLanguage] = useState('Python')
  const [framework, setFramework] = useState('FastAPI')
  const [requirements, setRequirements] = useState('')
  const [dockerfile, setDockerfile] = useState('')
  const [explanation, setExplanation] = useState('')
  const [optimizeInput, setOptimizeInput] = useState('')
  const [optimizeResult, setOptimizeResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const headers = { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }

  const generate = async () => {
    setError(''); setDockerfile(''); setExplanation(''); setLoading(true)
    try {
      const res = await fetch(`${API_URL}/docker/generate`, {
        method: 'POST', headers,
        body: JSON.stringify({ language, framework: framework === 'None' ? '' : framework, requirements }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setDockerfile(data.dockerfile)
      setExplanation(data.explanation || '')
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  const optimize = async () => {
    if (!optimizeInput.trim()) { setError('Paste a Dockerfile to optimize.'); return }
    setError(''); setOptimizeResult(null); setLoading(true)
    try {
      const res = await fetch(`${API_URL}/docker/optimize`, {
        method: 'POST', headers,
        body: JSON.stringify({ dockerfile_content: optimizeInput }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setOptimizeResult(await res.json())
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:20 }}>
      <div className="chip-group">
        <button className={`chip ${tab==='generate'?'active':''}`} onClick={() => setTab('generate')}>⚡ Generate</button>
        <button className={`chip ${tab==='optimize'?'active':''}`} onClick={() => setTab('optimize')}>🚀 Optimize</button>
      </div>

      {tab === 'generate' && (
        <div className="split-layout">
          <div className="card" style={{ display:'flex', flexDirection:'column', gap:18 }}>
            <div className="section-header" style={{ marginBottom:0 }}>
              <h2>🐳 Dockerfile Generator</h2><p>Generate production-ready Dockerfiles instantly</p>
            </div>
            <div className="form-group">
              <label className="form-label">Language</label>
              <select id="language-select" className="form-select" value={language}
                onChange={e => { setLanguage(e.target.value); setFramework((FRAMEWORKS[e.target.value]||['None'])[0]) }}>
                {LANGUAGES.map(l => <option key={l}>{l}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Framework</label>
              <select id="framework-select" className="form-select" value={framework} onChange={e => setFramework(e.target.value)}>
                {(FRAMEWORKS[language]||['None']).map(f => <option key={f}>{f}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Additional Requirements <span style={{ color:'var(--text-muted)', fontWeight:400, textTransform:'none' }}>(optional)</span></label>
              <textarea id="requirements-input" className="form-textarea"
                placeholder="e.g. multi-stage build, health check, non-root user, port 8080…"
                value={requirements} onChange={e => setRequirements(e.target.value)} style={{ minHeight:90 }} />
            </div>
            <ErrorBox msg={error} />
            <button id="generate-dockerfile-btn" className="btn btn-primary" onClick={generate} disabled={loading} style={{ alignSelf:'flex-start' }}>
              {loading ? <><Spinner /> Generating…</> : '⚡ Generate Dockerfile'}
            </button>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            <CodePanel title="Dockerfile" icon="🐳" content={dockerfile}
              placeholder="Your generated Dockerfile will appear here" placeholderIcon="🐳"
              copied={copied} onCopy={() => copyToClipboard(dockerfile, setCopied)} />
            {explanation && <div className="result-card"><div className="result-card-header">💡 Design Choices</div><div className="result-card-body">{explanation}</div></div>}
          </div>
        </div>
      )}

      {tab === 'optimize' && (
        <div className="split-layout">
          <div className="card" style={{ display:'flex', flexDirection:'column', gap:18 }}>
            <div className="section-header" style={{ marginBottom:0 }}>
              <h2>🚀 Dockerfile Optimizer</h2><p>Detect inefficiencies and apply best practices</p>
            </div>
            <div className="form-group">
              <label className="form-label">Paste your Dockerfile</label>
              <textarea className="form-textarea" placeholder="FROM python:3.11&#10;WORKDIR /app&#10;COPY . .&#10;RUN pip install -r requirements.txt&#10;CMD [&quot;python&quot;, &quot;app.py&quot;]"
                value={optimizeInput} onChange={e => setOptimizeInput(e.target.value)} style={{ minHeight:240, fontFamily:'var(--font-mono)', fontSize:13 }} />
            </div>
            <ErrorBox msg={error} />
            <button className="btn btn-primary" onClick={optimize} disabled={loading || !optimizeInput.trim()} style={{ alignSelf:'flex-start' }}>
              {loading ? <><Spinner /> Optimizing…</> : '🚀 Optimize'}
            </button>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            {optimizeResult ? <>
              <CodePanel title="Optimized Dockerfile" icon="✅" content={optimizeResult.optimized}
                placeholder="" copied={copied} onCopy={() => copyToClipboard(optimizeResult.optimized, setCopied)} />
              {optimizeResult.improvements?.length > 0 && (
                <div className="card">
                  <div className="section-header" style={{ marginBottom:12 }}><h2>🛠️ Improvements</h2></div>
                  {optimizeResult.improvements.map((imp, i) => (
                    <div key={i} className="improvement-item">{imp}</div>
                  ))}
                </div>
              )}
            </> : <div className="code-panel"><div className="code-placeholder"><div className="code-placeholder-icon">🚀</div><span>Optimized Dockerfile will appear here</span></div></div>}
          </div>
        </div>
      )}
    </div>
  )
}
