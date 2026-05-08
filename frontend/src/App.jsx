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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem('sidebar_collapsed') === 'true')
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark')

  useEffect(() => {
    document.body.className = theme === 'light' ? 'theme-light' : ''
    localStorage.setItem('theme', theme)
  }, [theme])

  useEffect(() => {
    localStorage.setItem('sidebar_collapsed', sidebarCollapsed)
  }, [sidebarCollapsed])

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

  const toggleSidebar = () => setSidebarCollapsed(!sidebarCollapsed)
  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark')

  const statusBadge = {
    checking: { cls: 'badge-amber', label: 'Checking…' },
    online:   { cls: 'badge-green', label: 'Backend Online' },
    offline:  { cls: 'badge-red',   label: 'Backend Offline' },
    error:    { cls: 'badge-red',   label: 'Backend Error' },
  }[backendStatus]

  if (!token) return <AuthScreen onLogin={handleLogin} />

  return (
    <div className={`app-container ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <div className="bg-glow bg-glow-1" />
      <div className="bg-glow bg-glow-2" />

      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="sidebar-logo">⚙️</div>
            <div className="sidebar-title-wrapper">
              <div className="sidebar-title">AI DevOps</div>
              <div className="sidebar-subtitle">Gemini · RAG</div>
            </div>
          </div>
          <button className="sidebar-toggle" onClick={toggleSidebar}>
            {sidebarCollapsed ? '❯' : '❮'}
          </button>
        </div>

        <nav className="sidebar-menu">
          {TABS.map(tab => (
            <button key={tab.id} id={`tab-${tab.id}`}
              className={`sidebar-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}>
              <span className="sidebar-icon">{tab.icon}</span>
              <span className="sidebar-label">{tab.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="theme-switch">
            {!sidebarCollapsed && <span style={{ fontSize: 11, fontWeight: 500 }}>Theme</span>}
            <button className="theme-toggle-btn" onClick={toggleTheme}>
              {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Layout Area */}
      <div className="main-layout">
        {/* Navbar */}
        <nav className="navbar">
          <div className="navbar-brand">
            <div className="navbar-title">{TABS.find(t => t.id === activeTab)?.label} Dashboard</div>
            <div className="navbar-subtitle">AI-powered DevOps Observability Platform</div>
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
      </div>
    </div>
  )
}

function MonitoringTab() {
  const [metricsText, setMetricsText] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [stats, setStats] = useState({ totalRequests: 0, successRequests: 0, failRequests: 0, endpoints: [], pyVersion: '3.12.7' })

  const parseMetrics = (text) => {
    const lines = text.split('\n')
    let total = 0
    let success = 0
    let fail = 0
    const endpointsMap = {}
    let pyVersion = '3.12.7'

    lines.forEach(line => {
      if (line.startsWith('http_requests_total')) {
        // Parse: http_requests_total{handler="/api/health",method="GET",status="2xx"} 1200.0
        const match = line.match(/handler="([^"]+)",method="([^"]+)",status="([^"]+)"\}\s+([\d.]+)/)
        if (match) {
          const [, handler, method, status, valStr] = match
          const count = parseFloat(valStr) || 0
          total += count
          if (status.startsWith('2')) {
            success += count
          } else if (status.startsWith('5') || status.startsWith('4')) {
            fail += count
          }
          const key = `${method} ${handler}`
          if (!endpointsMap[key]) {
            endpointsMap[key] = { handler, method, status, count: 0 }
          }
          endpointsMap[key].count += count
        }
      } else if (line.startsWith('python_info')) {
        const match = line.match(/version="([^"]+)"/)
        if (match) pyVersion = match[1]
      }
    })

    const endpoints = Object.values(endpointsMap).sort((a, b) => b.count - a.count)
    return { totalRequests: total, successRequests: success, failRequests: fail, endpoints, pyVersion }
  }

  const fetchMetrics = async () => {
    try {
      const res = await fetch(`${API_URL}/metrics`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const text = await res.text()
      setMetricsText(text)
      setStats(parseMetrics(text))
      setError('')
    } catch (err) {
      console.warn('Failed to fetch metrics:', err)
      setError('Failed to fetch live API metrics.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMetrics()
    const interval = setInterval(fetchMetrics, 5000)
    return () => clearInterval(interval)
  }, [])

  const successRate = stats.totalRequests > 0 ? ((stats.successRequests / stats.totalRequests) * 100).toFixed(1) : '100.0'

  const links = [
    { label: 'Grafana Dashboards', url: 'http://localhost:3000', icon: '📈', desc: 'CPU, memory, container uptime, API latency' },
    { label: 'Prometheus Metrics', url: 'http://localhost:9090', icon: '📊', desc: 'Raw metrics explorer and query interface' },
    { label: 'API Metrics (/metrics)', url: `${API_URL}/metrics`, icon: '🔢', desc: 'FastAPI Prometheus exposition endpoint' },
    { label: 'API Docs (Swagger)', url: `${API_URL}/docs`, icon: '📖', desc: 'Interactive API documentation for all endpoints' },
  ]

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:24 }}>
      {/* Live Stats Dashboard */}
      <div className="card">
        <div style={{ display:'flex', alignItems:'center', justifyBetween:'space-between', marginBottom:20, flexWrap:'wrap', gap:12 }}>
          <div className="section-header" style={{ marginBottom:0 }}>
            <h2>📊 Real-Time API Metrics Dashboard</h2>
            <p>Live system telemetry parsed from FastAPI Prometheus exporter (polled every 5s)</p>
          </div>
          <span className="badge badge-green" style={{ marginLeft:'auto' }}>
            <span className="dot" /> Live Telemetry
          </span>
        </div>

        {error && <div className="error-box" style={{ marginBottom:16 }}>⚠️ {error} (Check if FastAPI backend is running on port 8000)</div>}

        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(220px, 1fr))', gap:16, marginBottom:20 }}>
          <div style={{ padding:20, background:'var(--bg-3)', border:'1px solid var(--border)', borderRadius:'var(--radius-lg)' }}>
            <div style={{ fontSize:12, fontWeight:600, color:'var(--text-muted)', textTransform:'uppercase', marginBottom:8 }}>⚡ Total Requests</div>
            <div style={{ fontSize:32, fontWeight:700, color:'var(--indigo-light)' }}>{stats.totalRequests}</div>
            <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:4 }}>All endpoints cumulative</div>
          </div>
          <div style={{ padding:20, background:'var(--bg-3)', border:'1px solid var(--border)', borderRadius:'var(--radius-lg)' }}>
            <div style={{ fontSize:12, fontWeight:600, color:'var(--text-muted)', textTransform:'uppercase', marginBottom:8 }}>📈 Success Rate</div>
            <div style={{ fontSize:32, fontWeight:700, color:'var(--green)' }}>{successRate}%</div>
            <div style={{ height:4, width:'100%', background:'rgba(255,255,255,0.08)', borderRadius:2, marginTop:8, overflow:'hidden' }}>
              <div style={{ height:'100%', width:`${successRate}%`, background:'var(--green)', transition:'width 0.3s' }} />
            </div>
          </div>
          <div style={{ padding:20, background:'var(--bg-3)', border:'1px solid var(--border)', borderRadius:'var(--radius-lg)' }}>
            <div style={{ fontSize:12, fontWeight:600, color:'var(--text-muted)', textTransform:'uppercase', marginBottom:8 }}>❌ Active Failures</div>
            <div style={{ fontSize:32, fontWeight:700, color:stats.failRequests > 0 ? 'var(--red)' : 'var(--text-dim)' }}>{stats.failRequests}</div>
            <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:4 }}>4xx & 5xx HTTP responses</div>
          </div>
          <div style={{ padding:20, background:'var(--bg-3)', border:'1px solid var(--border)', borderRadius:'var(--radius-lg)' }}>
            <div style={{ fontSize:12, fontWeight:600, color:'var(--text-muted)', textTransform:'uppercase', marginBottom:8 }}>🐍 Runtime Env</div>
            <div style={{ fontSize:20, fontWeight:700, color:'var(--cyan)', marginTop:8 }}>Python {stats.pyVersion}</div>
            <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:12 }}>FastAPI / CPython Engine</div>
          </div>
        </div>

        {/* Endpoint breakdown */}
        <div style={{ marginTop:24 }}>
          <h3 style={{ fontSize:12, fontWeight:600, marginBottom:12, color:'var(--text-dim)', textTransform:'uppercase', letterSpacing:0.5 }}>🎯 Endpoint Statistics Breakdown</h3>
          <div style={{ overflowX:'auto', background:'var(--bg-3)', borderRadius:'var(--radius-md)', border:'1px solid var(--border)' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13, textAlign:'left' }}>
              <thead>
                <tr style={{ borderBottom:'1px solid var(--border)', background:'rgba(255,255,255,0.02)' }}>
                  <th style={{ padding:'12px 16px', color:'var(--text-muted)' }}>Method</th>
                  <th style={{ padding:'12px 16px', color:'var(--text-muted)' }}>Endpoint Handler</th>
                  <th style={{ padding:'12px 16px', color:'var(--text-muted)' }}>Status</th>
                  <th style={{ padding:'12px 16px', color:'var(--text-muted)', textAlign:'right' }}>Total Calls</th>
                </tr>
              </thead>
              <tbody>
                {stats.endpoints.length === 0 ? (
                  <tr>
                    <td colSpan="4" style={{ padding:'24px 16px', textAlign:'center', color:'var(--text-muted)' }}>No API activity tracked yet. Use features to generate metrics!</td>
                  </tr>
                ) : (
                  stats.endpoints.map((e, idx) => (
                    <tr key={idx} style={{ borderBottom:'1px solid var(--border)' }}>
                      <td style={{ padding:'12px 16px' }}>
                        <span style={{ 
                          padding:'3px 8px', borderRadius:4, fontSize:10, fontWeight:700,
                          background: e.method === 'GET' ? 'var(--cyan-dim)' : 'var(--indigo-dim)',
                          color: e.method === 'GET' ? 'var(--cyan)' : 'var(--indigo-light)'
                        }}>{e.method}</span>
                      </td>
                      <td style={{ padding:'12px 16px', fontFamily:'var(--font-mono)', fontSize:12 }}>{e.handler}</td>
                      <td style={{ padding:'12px 16px' }}>
                        <span className={`badge ${e.status.startsWith('2') ? 'badge-green' : e.status.startsWith('5') ? 'badge-red' : 'badge-amber'}`}>
                          {e.status}
                        </span>
                      </td>
                      <td style={{ padding:'12px 16px', textAlign:'right', fontWeight:600, color:'var(--text)' }}>{e.count}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* External Observability Links */}
      <div className="card">
        <div className="section-header"><h2>🔧 Quick Access Observability Links</h2><p>Launch external dashboards and interactive documentations</p></div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(260px,1fr))', gap:16 }}>
          {links.map(({ label, url, icon, desc }) => (
            <a key={url} href={url} target="_blank" rel="noreferrer"
              style={{ display:'block', padding:20, background:'var(--bg-3)', border:'1px solid var(--border)', borderRadius:'var(--radius-lg)', transition:'all 0.2s', textDecoration:'none' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor='rgba(99,102,241,0.4)'; e.currentTarget.style.transform='translateY(-2px)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor='var(--border)'; e.currentTarget.style.transform='none' }}>
              <div style={{ fontSize:28, marginBottom:10 }}>{icon}</div>
              <div style={{ fontSize:15, fontWeight:600, marginBottom:6 }}>{label}</div>
              <div style={{ fontSize:13, color:'var(--text-muted)' }}>{desc}</div>
              <div style={{ fontSize:11, color:'var(--indigo-light)', marginTop:10 }}>↗ Launch {label}</div>
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}
