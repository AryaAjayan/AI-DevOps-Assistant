import { useState } from 'react'
import { API_URL, Spinner, ErrorBox, CodePanel, copyToClipboard } from '../utils.jsx'

const SEV_STYLES = {
  critical: { color:'#ff3333', bg:'rgba(255,51,51,0.12)' },
  high:     { color:'var(--red)', bg:'var(--red-dim)' },
  medium:   { color:'var(--amber)', bg:'var(--amber-dim)' },
  low:      { color:'var(--green)', bg:'var(--green-dim)' },
  info:     { color:'var(--text-dim)', bg:'var(--surface)' },
}

const SAMPLE_DF = `FROM python:latest
RUN apt-get update && apt-get install -y curl wget vim
COPY . .
RUN pip install -r requirements.txt
ENV SECRET_KEY=my-super-secret-key-123
EXPOSE 22 80 8000
CMD ["python", "app.py"]`

export default function SecurityTab({ token }) {
  const [dockerfile, setDockerfile] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showHardened, setShowHardened] = useState(false)
  const [copied, setCopied] = useState(false)

  const headers = { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }

  const scan = async () => {
    if (!dockerfile.trim()) { setError('Paste a Dockerfile to scan.'); return }
    setError(''); setResult(null); setLoading(true)
    try {
      const res = await fetch(`${API_URL}/security/scan`, {
        method: 'POST', headers,
        body: JSON.stringify({ dockerfile_content: dockerfile }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setResult(await res.json())
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  const riskColor = result ? (SEV_STYLES[result.overall_risk] || SEV_STYLES.info) : null

  return (
    <div className="split-layout">
      <div className="card" style={{ display:'flex', flexDirection:'column', gap:18 }}>
        <div className="section-header" style={{ marginBottom:0 }}><h2>🔐 Security Scanner</h2><p>Detect vulnerabilities in Dockerfiles</p></div>
        <div className="form-group">
          <div style={{ display:'flex', justifyContent:'space-between' }}>
            <label className="form-label">Dockerfile to Scan</label>
            <button className="btn btn-ghost" style={{ fontSize:11, padding:'3px 10px' }} onClick={() => setDockerfile(SAMPLE_DF)}>Load Vulnerable Sample</button>
          </div>
          <textarea className="form-textarea" value={dockerfile} onChange={e => setDockerfile(e.target.value)}
            placeholder="Paste your Dockerfile here…"
            style={{ minHeight:220, fontFamily:'var(--font-mono)', fontSize:12 }} />
        </div>
        <ErrorBox msg={error} />
        <button className="btn btn-primary" onClick={scan} disabled={loading || !dockerfile.trim()} style={{ alignSelf:'flex-start' }}>
          {loading ? <><Spinner /> Scanning…</> : '🔍 Scan Dockerfile'}
        </button>
      </div>

      <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
        {loading && <div className="card"><div className="code-placeholder"><Spinner size={32} /><span>Scanning for vulnerabilities…</span></div></div>}
        {result && <>
          <div className="card" style={{ borderColor: riskColor?.color ? `${riskColor.color}55` : 'var(--border)' }}>
            <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:12 }}>
              <span style={{ fontSize:28 }}>{result.overall_risk === 'safe' ? '✅' : result.overall_risk === 'low' ? '🟡' : '🚨'}</span>
              <div>
                <div style={{ fontSize:13, color:'var(--text-muted)', marginBottom:2 }}>Overall Risk</div>
                <span style={{ fontWeight:700, fontSize:16, color: riskColor?.color, background: riskColor?.bg, padding:'2px 12px', borderRadius:12, textTransform:'uppercase' }}>
                  {result.overall_risk}
                </span>
              </div>
            </div>
            <p style={{ fontSize:13, color:'var(--text-dim)', lineHeight:1.6 }}>{result.summary}</p>
          </div>

          {result.issues?.length > 0 && (
            <div className="card" style={{ padding:0, overflow:'hidden' }}>
              <div style={{ padding:'12px 16px', borderBottom:'1px solid var(--border)', fontSize:14, fontWeight:600 }}>
                🚨 {result.issues.length} Issue{result.issues.length !== 1 ? 's' : ''} Found
              </div>
              {result.issues.map((issue, i) => {
                const style = SEV_STYLES[issue.severity] || SEV_STYLES.info
                return (
                  <div key={i} className="issue-item">
                    <span className="issue-sev" style={{ color: style.color, background: style.bg }}>
                      {issue.severity.toUpperCase()}
                    </span>
                    <div style={{ flex:1 }}>
                      <div style={{ fontSize:13, fontWeight:500, marginBottom:3 }}>{issue.description}</div>
                      <div style={{ fontSize:12, color:'var(--green)' }}>💡 Fix: {issue.fix}</div>
                      {issue.line > 0 && <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:2 }}>Line {issue.line}</div>}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {result.hardened_dockerfile && (
            <>
              <button className="btn btn-ghost" onClick={() => setShowHardened(!showHardened)}>
                {showHardened ? '▲ Hide' : '▼ Show'} Hardened Dockerfile
              </button>
              {showHardened && (
                <CodePanel title="Hardened Dockerfile" icon="🛡️" content={result.hardened_dockerfile}
                  placeholder="" placeholderIcon="🛡️" copied={copied}
                  onCopy={() => copyToClipboard(result.hardened_dockerfile, setCopied)} />
              )}
            </>
          )}
        </>}
        {!result && !loading && <div className="code-panel"><div className="code-placeholder"><div className="code-placeholder-icon">🔐</div><span>Scan results will appear here</span></div></div>}
      </div>
    </div>
  )
}
