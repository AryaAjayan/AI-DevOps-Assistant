import { useState } from 'react'
import { API_URL, Spinner, ErrorBox } from '../utils.jsx'

export default function AuthScreen({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    if (!username.trim() || !password.trim()) {
      setError('Please enter username and password.')
      return
    }
    setError(''); setLoading(true)
    try {
      const res = await fetch(`${API_URL}/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      })
      const data = await res.json()
      if (!res.ok) {
        // FastAPI returns detail as either a string or an array of validation error objects
        const detail = data.detail
        if (Array.isArray(detail)) {
          throw new Error(detail.map(e => `${e.loc?.slice(-1)[0] ?? 'field'}: ${e.msg}`).join('; '))
        }
        throw new Error(typeof detail === 'string' ? detail : 'Auth failed')
      }
      localStorage.setItem('token', data.access_token)
      localStorage.setItem('username', data.username)
      onLogin(data.username, data.access_token)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const handleKey = (e) => { if (e.key === 'Enter') submit() }

  return (
    <div className="auth-screen">
      <div className="bg-glow bg-glow-1" />
      <div className="bg-glow bg-glow-2" />
      <div className="auth-card">
        <div className="auth-logo">⚙️</div>
        <div className="auth-title">AI DevOps Assistant</div>
        <div className="auth-subtitle">Production-grade DevOps AI Platform</div>
        <div className="auth-tabs">
          <button className={`auth-tab ${mode === 'login' ? 'active' : ''}`} onClick={() => { setMode('login'); setError('') }}>Sign In</button>
          <button className={`auth-tab ${mode === 'register' ? 'active' : ''}`} onClick={() => { setMode('register'); setError('') }}>Create Account</button>
        </div>
        {error && <div className="auth-error">⚠️ {error}</div>}
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">Username</label>
          <input className="form-input" placeholder="your-username" value={username}
            onChange={e => setUsername(e.target.value)} onKeyDown={handleKey} autoFocus />
        </div>
        <div className="form-group" style={{ marginBottom: 20 }}>
          <label className="form-label">Password</label>
          <input className="form-input" type="password" placeholder="••••••••" value={password}
            onChange={e => setPassword(e.target.value)} onKeyDown={handleKey} />
        </div>
        <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}
          onClick={submit} disabled={loading}>
          {loading ? <><Spinner /> {mode === 'login' ? 'Signing in…' : 'Creating…'}</> : (mode === 'login' ? '🔐 Sign In' : '🚀 Create Account')}
        </button>
        <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', marginTop: 16 }}>
          Credentials are stored securely with bcrypt + JWT
        </p>
      </div>
    </div>
  )
}
