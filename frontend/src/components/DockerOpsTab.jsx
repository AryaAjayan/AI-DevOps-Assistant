import { useState, useEffect, useRef } from 'react'
import { API_URL, Spinner, ErrorBox, CodePanel, copyToClipboard } from '../utils.jsx'

const WS_URL = import.meta.env.VITE_WS_URL || (window.location.protocol === 'https:' ? 'wss://' : 'ws://') + window.location.host

export default function DockerOpsTab({ token }) {
  const [tab, setTab] = useState('build')
  // Build state
  const [dockerfile, setDockerfile] = useState('')
  const [imageTag, setImageTag] = useState('myapp:latest')
  const [buildResult, setBuildResult] = useState(null)
  const [buildLoading, setBuildLoading] = useState(false)
  const [buildError, setBuildError] = useState('')
  // Run state
  const [runImageTag, setRunImageTag] = useState('myapp:latest')
  const [hostPort, setHostPort] = useState('8080')
  const [containerPort, setContainerPort] = useState('8000')
  const [memLimit, setMemLimit] = useState('512m')
  const [runResult, setRunResult] = useState(null)
  const [runLoading, setRunLoading] = useState(false)
  const [runError, setRunError] = useState('')
  // Containers state
  const [containers, setContainers] = useState([])
  const [containersLoading, setContainersLoading] = useState(false)
  // WebSocket stream
  const [streamId, setStreamId] = useState('')
  const [streamLogs, setStreamLogs] = useState([])
  const [streaming, setStreaming] = useState(false)
  const wsRef = useRef(null)
  const logsEndRef = useRef(null)
  // K8s state
  const [k8sApp, setK8sApp] = useState('myapp')
  const [k8sImage, setK8sImage] = useState('myapp:latest')
  const [k8sReplicas, setK8sReplicas] = useState('2')
  const [k8sResult, setK8sResult] = useState(null)
  const [k8sLoading, setK8sLoading] = useState(false)
  const [k8sError, setK8sError] = useState('')
  const [k8sTab, setK8sTab] = useState('deployment')
  const [copied, setCopied] = useState(false)

  const headers = { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }

  useEffect(() => { logsEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [streamLogs])

  const buildImage = async () => {
    if (!dockerfile.trim() || !imageTag.trim()) { setBuildError('Provide Dockerfile and image tag.'); return }
    setBuildError(''); setBuildResult(null); setBuildLoading(true)
    try {
      const res = await fetch(`${API_URL}/docker/build`, {
        method: 'POST', headers,
        body: JSON.stringify({ dockerfile_content: dockerfile, image_tag: imageTag }),
      })
      setBuildResult(await res.json())
    } catch (e) { setBuildError(e.message) }
    finally { setBuildLoading(false) }
  }

  const runContainer = async () => {
    setRunError(''); setRunResult(null); setRunLoading(true)
    try {
      const res = await fetch(`${API_URL}/docker/run`, {
        method: 'POST', headers,
        body: JSON.stringify({ image_tag: runImageTag, host_port: parseInt(hostPort)||null, container_port: parseInt(containerPort)||8000, memory_limit: memLimit }),
      })
      setRunResult(await res.json())
    } catch (e) { setRunError(e.message) }
    finally { setRunLoading(false) }
  }

  const fetchContainers = async () => {
    setContainersLoading(true)
    try {
      const res = await fetch(`${API_URL}/docker/running`, { headers })
      setContainers(res.ok ? await res.json() : [])
    } catch { setContainers([]) }
    finally { setContainersLoading(false) }
  }

  const stopContainer = async (id) => {
    await fetch(`${API_URL}/docker/stop/${id}`, { method: 'DELETE', headers })
    fetchContainers()
  }

  const startStream = () => {
    if (!streamId.trim()) return
    setStreamLogs([]); setStreaming(true)
    const ws = new WebSocket(`${WS_URL}/ws/logs/${streamId}`)
    wsRef.current = ws
    ws.onmessage = e => setStreamLogs(prev => [...prev.slice(-500), e.data])
    ws.onclose = () => setStreaming(false)
    ws.onerror = () => setStreaming(false)
  }

  const stopStream = () => { wsRef.current?.close(); setStreaming(false) }

  const generateK8s = async () => {
    setK8sError(''); setK8sResult(null); setK8sLoading(true)
    try {
      const res = await fetch(`${API_URL}/docker/k8s/generate`, {
        method: 'POST', headers,
        body: JSON.stringify({ app_name: k8sApp, image_tag: k8sImage, replicas: parseInt(k8sReplicas)||2, container_port: 8000, service_type: 'LoadBalancer' }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setK8sResult(await res.json())
    } catch (e) { setK8sError(e.message) }
    finally { setK8sLoading(false) }
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:20 }}>
      <div className="chip-group">
        {[['build','🔨 Build'],['run','▶️ Run'],['manage','📦 Manage'],['stream','📡 Stream'],['k8s','☸️ Kubernetes']].map(([id,label]) => (
          <button key={id} className={`chip ${tab===id?'active':''}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      {tab === 'build' && (
        <div className="split-layout">
          <div className="card" style={{ display:'flex', flexDirection:'column', gap:16 }}>
            <div className="section-header" style={{ marginBottom:0 }}><h2>🔨 Build Docker Image</h2><p>Build from Dockerfile content</p></div>
            <div className="form-group">
              <label className="form-label">Image Tag</label>
              <input className="form-input" value={imageTag} onChange={e => setImageTag(e.target.value)} placeholder="myapp:latest" />
            </div>
            <div className="form-group">
              <label className="form-label">Dockerfile Content</label>
              <textarea className="form-textarea" value={dockerfile} onChange={e => setDockerfile(e.target.value)}
                placeholder="FROM python:3.11-slim&#10;WORKDIR /app&#10;COPY . .&#10;RUN pip install fastapi uvicorn&#10;CMD [&quot;uvicorn&quot;, &quot;main:app&quot;, &quot;--host&quot;, &quot;0.0.0.0&quot;]"
                style={{ minHeight:200, fontFamily:'var(--font-mono)', fontSize:12 }} />
            </div>
            <ErrorBox msg={buildError} />
            <button className="btn btn-primary" onClick={buildImage} disabled={buildLoading} style={{ alignSelf:'flex-start' }}>
              {buildLoading ? <><Spinner /> Building…</> : '🔨 Build Image'}
            </button>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            {buildResult && <>
              <div className={`result-card`} style={{ borderColor: buildResult.success ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)' }}>
                <div className="result-card-header" style={{ color: buildResult.success ? 'var(--green)' : 'var(--red)' }}>
                  {buildResult.success ? '✅ Build Successful' : '❌ Build Failed'}
                </div>
                <div className="result-card-body">
                  {buildResult.image_id && <><strong>Image ID:</strong> {buildResult.image_id}<br /></>}
                  {(buildResult.error || buildResult.detail) && <><strong>Error:</strong> {buildResult.error || buildResult.detail}<br /></>}
                  {buildResult.suggestions?.map((s,i) => <div key={i}>💡 {s}</div>)}
                  {!buildResult.suggestions && (buildResult.detail || buildResult.error) && <div>💡 Ensure your Dockerfile has valid syntax and Docker Desktop is running.</div>}
                </div>
              </div>
              <CodePanel title="Build Logs" icon="📋" content={buildResult.build_logs || buildResult.detail || buildResult.error || 'No logs available.'} placeholder="" placeholderIcon="📋" copied={copied} onCopy={() => copyToClipboard(buildResult.build_logs || buildResult.detail || buildResult.error, setCopied)} />
            </>}
            {!buildResult && <div className="code-panel"><div className="code-placeholder"><div className="code-placeholder-icon">🔨</div><span>Build output will appear here</span></div></div>}
          </div>
        </div>
      )}

      {tab === 'run' && (
        <div className="split-layout">
          <div className="card" style={{ display:'flex', flexDirection:'column', gap:16 }}>
            <div className="section-header" style={{ marginBottom:0 }}><h2>▶️ Run Container</h2><p>Launch from a built image</p></div>
            <div className="form-group"><label className="form-label">Image Tag</label><input className="form-input" value={runImageTag} onChange={e => setRunImageTag(e.target.value)} /></div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
              <div className="form-group"><label className="form-label">Host Port</label><input className="form-input" value={hostPort} onChange={e => setHostPort(e.target.value)} placeholder="8080" /></div>
              <div className="form-group"><label className="form-label">Container Port</label><input className="form-input" value={containerPort} onChange={e => setContainerPort(e.target.value)} placeholder="8000" /></div>
            </div>
            <div className="form-group"><label className="form-label">Memory Limit</label><input className="form-input" value={memLimit} onChange={e => setMemLimit(e.target.value)} placeholder="512m" /></div>
            <ErrorBox msg={runError} />
            <button className="btn btn-success" onClick={runContainer} disabled={runLoading} style={{ alignSelf:'flex-start' }}>
              {runLoading ? <><Spinner /> Starting…</> : '▶️ Run Container'}
            </button>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            {runResult && <div className="result-card" style={{ borderColor: runResult.success ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)' }}>
              <div className="result-card-header" style={{ color: runResult.success ? 'var(--green)' : 'var(--red)' }}>
                {runResult.success ? '✅ Container Running' : '❌ Container Failed'}
              </div>
              <div className="result-card-body">
                {runResult.container_id && <><strong>ID:</strong> {runResult.container_id}<br /></>}
                {runResult.port_mapping && <><strong>Ports:</strong> {runResult.port_mapping}<br /></>}
                {(runResult.error || runResult.detail) && <><strong>Error:</strong> {runResult.error || runResult.detail}<br /></>}
                {runResult.debug_suggestions?.map((s,i) => <div key={i}>💡 {s}</div>)}
                {!runResult.debug_suggestions && (runResult.detail || runResult.error) && <div>💡 Verify your Docker image tag exists and container ports are open.</div>}
              </div>
            </div>}
            {runResult && (runResult.startup_logs || runResult.detail || runResult.error) && <CodePanel title="Startup Logs" icon="📋" content={runResult.startup_logs || runResult.detail || runResult.error} placeholder="" placeholderIcon="📋" copied={copied} onCopy={() => copyToClipboard(runResult.startup_logs || runResult.detail || runResult.error, setCopied)} />}
            {!runResult && <div className="code-panel"><div className="code-placeholder"><div className="code-placeholder-icon">▶️</div><span>Run output will appear here</span></div></div>}
          </div>
        </div>
      )}

      {tab === 'manage' && (
        <div className="card" style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <div className="section-header" style={{ marginBottom:0 }}><h2>📦 Running Containers</h2><p>View and manage active containers</p></div>
            <button className="btn btn-ghost" onClick={fetchContainers} disabled={containersLoading}>
              {containersLoading ? <><Spinner /> Refreshing…</> : '🔄 Refresh'}
            </button>
          </div>
          {containers.length === 0 && !containersLoading && <p style={{ color:'var(--text-muted)', fontSize:13 }}>No running containers. Click Refresh to load, or run a container first.</p>}
          {containers.map(c => (
            <div key={c.id} className="container-row">
              <div className="container-info">
                <div className="container-name">{c.name}</div>
                <div className="container-meta">{c.image} · {c.id}</div>
              </div>
              <span className={`badge ${c.status === 'running' ? 'badge-green' : 'badge-amber'}`}>{c.status}</span>
              <button className="btn btn-danger" style={{ padding:'6px 12px', fontSize:12 }} onClick={() => stopContainer(c.id)}>⏹ Stop</button>
            </div>
          ))}
        </div>
      )}

      {tab === 'stream' && (
        <div className="card" style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <div className="section-header" style={{ marginBottom:0 }}><h2>📡 Live Log Stream</h2><p>Real-time WebSocket log streaming from containers</p></div>
          <div style={{ display:'flex', gap:10 }}>
            <input className="form-input" style={{ flex:1 }} placeholder="Container ID or name" value={streamId} onChange={e => setStreamId(e.target.value)} />
            <button className={`btn ${streaming ? 'btn-danger' : 'btn-primary'}`} onClick={streaming ? stopStream : startStream}>
              {streaming ? '⏹ Stop' : '▶️ Start'}
            </button>
          </div>
          {streaming && <div className="stream-indicator"><div className="stream-dot" />Streaming live logs…</div>}
          <div className="log-stream">
            {streamLogs.length === 0 && !streaming && <span style={{ color:'var(--text-muted)' }}>Enter a container ID and click Start to stream logs in real-time.</span>}
            {streamLogs.map((line, i) => <div key={i} className="log-line">{line}</div>)}
            <div ref={logsEndRef} />
          </div>
        </div>
      )}

      {tab === 'k8s' && (
        <div className="split-layout">
          <div className="card" style={{ display:'flex', flexDirection:'column', gap:16 }}>
            <div className="section-header" style={{ marginBottom:0 }}><h2>☸️ Kubernetes Generator</h2><p>Generate production K8s manifests with HPA</p></div>
            <div className="form-group"><label className="form-label">App Name</label><input className="form-input" value={k8sApp} onChange={e => setK8sApp(e.target.value)} /></div>
            <div className="form-group"><label className="form-label">Image Tag</label><input className="form-input" value={k8sImage} onChange={e => setK8sImage(e.target.value)} /></div>
            <div className="form-group"><label className="form-label">Replicas</label><input className="form-input" type="number" min="1" max="20" value={k8sReplicas} onChange={e => setK8sReplicas(e.target.value)} /></div>
            <ErrorBox msg={k8sError} />
            <button className="btn btn-primary" onClick={generateK8s} disabled={k8sLoading} style={{ alignSelf:'flex-start' }}>
              {k8sLoading ? <><Spinner /> Generating…</> : '☸️ Generate Manifests'}
            </button>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            {k8sResult ? <>
              <div className="chip-group">
                {['deployment','service','hpa'].filter(t => k8sResult[`${t}_yaml`]).map(t => (
                  <button key={t} className={`chip ${k8sTab===t?'active':''}`} onClick={() => setK8sTab(t)} style={{ textTransform:'capitalize' }}>{t}</button>
                ))}
              </div>
              <CodePanel title={`${k8sTab}.yaml`} icon="☸️"
                content={k8sResult[`${k8sTab}_yaml`] || ''} placeholder="" placeholderIcon="☸️"
                copied={copied} onCopy={() => copyToClipboard(k8sResult[`${k8sTab}_yaml`]||'', setCopied)} />
            </> : <div className="code-panel"><div className="code-placeholder"><div className="code-placeholder-icon">☸️</div><span>Kubernetes manifests will appear here</span></div></div>}
          </div>
        </div>
      )}
    </div>
  )
}
