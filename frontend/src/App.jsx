import { useState, useEffect } from 'react'
import './App.css'
import { API_URL, fetchWithTimeout } from './utils.jsx'
import AuthScreen from './components/AuthScreen.jsx'
import ChatTab from './components/ChatTab.jsx'
import LogsTab from './components/LogsTab.jsx'
import DockerTab from './components/DockerTab.jsx'
import DockerOpsTab from './components/DockerOpsTab.jsx'
import CICDTab from './components/CICDTab.jsx'
import CloudTab from './components/CloudTab.jsx'
import SecurityTab from './components/SecurityTab.jsx'

const TABS = [
  { id: 'chat',       label: 'AI Chat',        icon: '💬' },
  { id: 'logs',       label: 'Log Analyzer',   icon: '📋' },
  { id: 'docker',     label: 'Dockerfile',     icon: '🐳' },
  { id: 'dockerops',  label: 'Docker Ops',     icon: '🔨' },
  { id: 'cicd',       label: 'CI/CD',          icon: '🔄' },
  { id: 'cloud',      label: 'Cloud Deploy',   icon: '☁️' },
  { id: 'security',   label: 'Security',       icon: '🔐' },
  { id: 'monitoring', label: 'Monitoring',     icon: '📊' },
]

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token') || '')
  const [username, setUsername] = useState(() => localStorage.getItem('username') || '')
  const [activeTab, setActiveTab] = useState('chat')
  const [backendStatus, setBackendStatus] = useState('checking')

  useEffect(() => {
    let timer;
    const check = async () => {
      try {
        const res = await fetchWithTimeout(`${API_URL}/api/health`, { timeout: 5000 });
        const status = res.ok ? 'online' : 'error';
        setBackendStatus(status);
        
        // If online, check less frequently (30s). If error/offline, check more often (5s)
        const nextInterval = status === 'online' ? 30000 : 5000;
        timer = setTimeout(check, nextInterval);
      } catch (err) {
        console.warn('Backend health check failed:', err);
        setBackendStatus('offline');
        timer = setTimeout(check, 5000); // Retry soon
      }
    }
    check();
    return () => clearTimeout(timer);
  }, [])

  const handleLogin = (u, t) => { setUsername(u); setToken(t) }
  const handleLogout = () => {
    localStorage.removeItem('token'); localStorage.removeItem('username')
    setToken(''); setUsername('')
  }

  const statusBadge = {
    checking: { cls: 'badge-amber', label: 'Checking…' },
    online:   { cls: 'badge-green', label: 'Backend Online' },
    offline:  { cls: 'badge-red',   label: 'Backend Offline' },
    error:    { cls: 'badge-red',   label: 'Backend Error' },
  }[backendStatus]

  if (!token) return <AuthScreen onLogin={handleLogin} />

  return (
    <>
      <div className="bg-glow bg-glow-1" />
      <div className="bg-glow bg-glow-2" />

      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar-brand">
          <div className="navbar-logo">⚙️</div>
          <div>
            <div className="navbar-title">AI DevOps Assistant</div>
            <div className="navbar-subtitle">Powered by Gemini · RAG-enhanced</div>
          </div>
        </div>
        <div className="navbar-right">
          <span className={`badge ${statusBadge.cls}`}>
            <span className="dot" />{statusBadge.label}
          </span>
          <span style={{ fontSize:13, color:'var(--text-muted)' }}>👤 {username}</span>
          <button className="btn btn-ghost" style={{ padding:'6px 14px', fontSize:12 }} onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </nav>

      {/* Tab Nav */}
      <div className="tab-nav">
        {TABS.map(tab => (
          <button key={tab.id} id={`tab-${tab.id}`}
            className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}>
            <span className="tab-icon">{tab.icon}</span>{tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <main className="main-content">
        {activeTab === 'chat'       && <ChatTab token={token} />}
        {activeTab === 'logs'       && <LogsTab token={token} />}
        {activeTab === 'docker'     && <DockerTab token={token} />}
        {activeTab === 'dockerops'  && <DockerOpsTab token={token} />}
        {activeTab === 'cicd'       && <CICDTab token={token} />}
        {activeTab === 'cloud'      && <CloudTab token={token} />}
        {activeTab === 'security'   && <SecurityTab token={token} />}
        {activeTab === 'monitoring' && <MonitoringTab />}
      </main>
    </>
  )
}

function MonitoringTab() {
  const links = [
    { label: 'Grafana Dashboards', url: 'http://localhost:3000', icon: '📈', desc: 'CPU, memory, container uptime, API latency' },
    { label: 'Prometheus Metrics', url: 'http://localhost:9090', icon: '📊', desc: 'Raw metrics explorer and query interface' },
    { label: 'API Metrics (/metrics)', url: `${API_URL}/metrics`, icon: '🔢', desc: 'FastAPI Prometheus exposition endpoint' },
    { label: 'API Docs (Swagger)', url: `${API_URL}/docs`, icon: '📖', desc: 'Interactive API documentation for all endpoints' },
  ]
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:20 }}>
      <div className="card">
        <div className="section-header"><h2>📊 Monitoring & Observability</h2><p>Access your observability stack</p></div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(280px,1fr))', gap:16 }}>
          {links.map(({ label, url, icon, desc }) => (
            <a key={url} href={url} target="_blank" rel="noreferrer"
              style={{ display:'block', padding:20, background:'var(--bg-3)', border:'1px solid var(--border)', borderRadius:'var(--radius-lg)', transition:'all 0.2s', textDecoration:'none' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor='rgba(99,102,241,0.4)'; e.currentTarget.style.transform='translateY(-2px)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor='var(--border)'; e.currentTarget.style.transform='none' }}>
              <div style={{ fontSize:28, marginBottom:10 }}>{icon}</div>
              <div style={{ fontSize:15, fontWeight:600, marginBottom:6 }}>{label}</div>
              <div style={{ fontSize:13, color:'var(--text-muted)' }}>{desc}</div>
              <div style={{ fontSize:11, color:'var(--indigo-light)', marginTop:10 }}>↗ {url}</div>
            </a>
          ))}
        </div>
      </div>
      <div className="card">
        <div className="section-header" style={{ marginBottom:12 }}><h2>🔧 Metrics Tracked</h2></div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(200px,1fr))', gap:12 }}>
          {[['⚡ API Latency','Request duration histograms per endpoint'],['🔢 Request Count','Total HTTP requests by method + status'],['💾 Memory','Container and process memory usage'],['🖥️ CPU','Container CPU utilization'],['🐳 Container Uptime','Health status of all services'],['❌ Error Rate','4xx/5xx error rate tracking']].map(([t,d]) => (
            <div key={t} style={{ padding:14, background:'var(--bg-3)', border:'1px solid var(--border)', borderRadius:'var(--radius-md)' }}>
              <div style={{ fontSize:13, fontWeight:600, marginBottom:4 }}>{t}</div>
              <div style={{ fontSize:12, color:'var(--text-muted)' }}>{d}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
