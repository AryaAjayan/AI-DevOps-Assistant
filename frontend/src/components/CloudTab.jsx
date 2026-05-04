import { useState } from 'react'
import { API_URL, Spinner, ErrorBox, CodePanel, copyToClipboard } from '../utils.jsx'

export default function CloudTab({ token }) {
  const [provider, setProvider] = useState('aws')
  const [serviceType, setServiceType] = useState('ecs')
  const [appName, setAppName] = useState('myapp')
  const [imageTag, setImageTag] = useState('myapp:latest')
  const [region, setRegion] = useState('us-east-1')
  const [port, setPort] = useState('8000')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const headers = { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }

  const awsServices = [['ecs','ECS (Fargate)'],['ec2','EC2']]
  const azureServices = [['aca','Container Apps'],['vm','Virtual Machine']]
  const services = provider === 'aws' ? awsServices : azureServices
  const regions = provider === 'aws'
    ? ['us-east-1','us-west-2','eu-west-1','ap-southeast-1']
    : ['eastus','westus2','northeurope','southeastasia']

  const deploy = async () => {
    setError(''); setResult(null); setLoading(true)
    try {
      const res = await fetch(`${API_URL}/cloud/deploy`, {
        method: 'POST', headers,
        body: JSON.stringify({ provider, service_type: serviceType, app_name: appName, image_tag: imageTag, region, port: parseInt(port)||8000 }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setResult(await res.json())
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  return (
    <div className="split-layout">
      <div className="card" style={{ display:'flex', flexDirection:'column', gap:18 }}>
        <div className="section-header" style={{ marginBottom:0 }}><h2>☁️ Cloud Deployment</h2><p>Generate AWS &amp; Azure deployment scripts</p></div>
        <div className="form-group">
          <label className="form-label">Cloud Provider</label>
          <div className="chip-group">
            {[['aws','☁️ AWS'],['azure','🔷 Azure']].map(([v,l]) => (
              <button key={v} className={`chip ${provider===v?'active':''}`}
                onClick={() => { setProvider(v); setServiceType(v==='aws'?'ecs':'aca') }}>{l}</button>
            ))}
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Service Type</label>
          <div className="chip-group">
            {services.map(([v,l]) => (
              <button key={v} className={`chip ${serviceType===v?'active':''}`} onClick={() => setServiceType(v)}>{l}</button>
            ))}
          </div>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
          <div className="form-group"><label className="form-label">App Name</label><input className="form-input" value={appName} onChange={e => setAppName(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">Port</label><input className="form-input" type="number" value={port} onChange={e => setPort(e.target.value)} /></div>
        </div>
        <div className="form-group"><label className="form-label">Docker Image</label><input className="form-input" value={imageTag} onChange={e => setImageTag(e.target.value)} placeholder="myapp:latest or registry/image:tag" /></div>
        <div className="form-group">
          <label className="form-label">Region</label>
          <select className="form-select" value={region} onChange={e => setRegion(e.target.value)}>
            {regions.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <ErrorBox msg={error} />
        <button className="btn btn-primary" onClick={deploy} disabled={loading} style={{ alignSelf:'flex-start' }}>
          {loading ? <><Spinner /> Generating…</> : '☁️ Generate Deploy Script'}
        </button>
      </div>

      <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
        {result ? <>
          {result.estimated_cost && (
            <div className="result-card" style={{ borderColor:'rgba(34,211,238,0.3)' }}>
              <div className="result-card-header" style={{ color:'var(--cyan)' }}>💰 Estimated Cost</div>
              <div className="result-card-body">{result.estimated_cost}</div>
            </div>
          )}
          {result.instructions?.length > 0 && (
            <div className="result-card" style={{ borderColor:'rgba(99,102,241,0.3)' }}>
              <div className="result-card-header">📋 Instructions</div>
              <div className="result-card-body">
                {result.instructions.map((s,i) => <div key={i} style={{ marginBottom:6 }}>{i+1}. {s}</div>)}
              </div>
            </div>
          )}
          <CodePanel title={result.script_filename} icon="☁️" content={result.deploy_script}
            placeholder="" placeholderIcon="☁️" copied={copied}
            onCopy={() => copyToClipboard(result.deploy_script, setCopied)} />
        </> : (
          <div className="code-panel">
            <div className="code-placeholder"><div className="code-placeholder-icon">☁️</div><span>Deployment script will appear here</span></div>
          </div>
        )}
      </div>
    </div>
  )
}
