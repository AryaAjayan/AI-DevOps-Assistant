import { useState } from 'react'
import { API_URL, Spinner, ErrorBox, CodePanel, copyToClipboard } from '../utils.jsx'

export default function CICDTab({ token }) {
  const [platform, setPlatform] = useState('github-actions')
  const [appType, setAppType] = useState('fastapi')
  const [registry, setRegistry] = useState('dockerhub')
  const [imageName, setImageName] = useState('myapp')
  const [deployTarget, setDeployTarget] = useState('none')
  const [runTests, setRunTests] = useState(true)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const headers = { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }

  const generate = async () => {
    setError(''); setResult(null); setLoading(true)
    try {
      const res = await fetch(`${API_URL}/cicd/generate`, {
        method: 'POST', headers,
        body: JSON.stringify({ platform, app_type: appType, docker_registry: registry, image_name: imageName, deploy_target: deployTarget, run_tests: runTests }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setResult(await res.json())
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  return (
    <div className="split-layout">
      <div className="card" style={{ display:'flex', flexDirection:'column', gap:18 }}>
        <div className="section-header" style={{ marginBottom:0 }}><h2>🔄 CI/CD Generator</h2><p>Generate production pipelines for GitHub Actions or GitLab CI</p></div>
        <div className="form-group">
          <label className="form-label">Platform</label>
          <div className="chip-group">
            {[['github-actions','GitHub Actions'],['gitlab-ci','GitLab CI']].map(([v,l]) => (
              <button key={v} className={`chip ${platform===v?'active':''}`} onClick={() => setPlatform(v)}>{l}</button>
            ))}
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">App Type</label>
          <select className="form-select" value={appType} onChange={e => setAppType(e.target.value)}>
            {['fastapi','flask','django','express','nestjs','nextjs','go','spring-boot','react'].map(v => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
          <div className="form-group">
            <label className="form-label">Docker Registry</label>
            <select className="form-select" value={registry} onChange={e => setRegistry(e.target.value)}>
              {[['dockerhub','Docker Hub'],['ecr','AWS ECR'],['acr','Azure ACR'],['ghcr','GitHub GHCR']].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Image Name</label>
            <input className="form-input" value={imageName} onChange={e => setImageName(e.target.value)} placeholder="myapp" />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Deploy Target</label>
          <select className="form-select" value={deployTarget} onChange={e => setDeployTarget(e.target.value)}>
            {[['none','No Deployment'],['aws-ecs','AWS ECS'],['azure-aca','Azure Container Apps'],['k8s','Kubernetes']].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <label style={{ display:'flex', alignItems:'center', gap:10, cursor:'pointer', fontSize:14, userSelect:'none' }}>
          <input type="checkbox" checked={runTests} onChange={e => setRunTests(e.target.checked)} style={{ width:16, height:16, accentColor:'var(--indigo)' }} />
          Include test step
        </label>
        <ErrorBox msg={error} />
        <button className="btn btn-primary" onClick={generate} disabled={loading} style={{ alignSelf:'flex-start' }}>
          {loading ? <><Spinner /> Generating…</> : '⚡ Generate Pipeline'}
        </button>
      </div>

      <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
        {result ? <>
          <div className="result-card" style={{ borderColor:'rgba(99,102,241,0.3)' }}>
            <div className="result-card-header">📁 Save as <code style={{ background:'var(--bg-3)', padding:'1px 6px', borderRadius:4, fontSize:12 }}>{result.filename}</code></div>
            <div className="result-card-body">{result.explanation}</div>
          </div>
          <CodePanel title={result.filename} icon="🔄" content={result.pipeline_yaml}
            placeholder="" placeholderIcon="🔄" copied={copied}
            onCopy={() => copyToClipboard(result.pipeline_yaml, setCopied)} />
        </> : (
          <div className="code-panel">
            <div className="code-placeholder"><div className="code-placeholder-icon">🔄</div><span>Your pipeline YAML will appear here</span></div>
          </div>
        )}
      </div>
    </div>
  )
}
