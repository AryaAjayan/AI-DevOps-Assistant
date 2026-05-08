import { useState, useEffect, useRef } from 'react'

const API_URL = import.meta.env.VITE_API_URL || ''  // Dynamic in prod, fallback to local proxy in dev

export { API_URL }

/**
 * Standard fetch with a fallback timeout for older browsers
 * where AbortSignal.timeout(ms) might not be available.
 */
export async function fetchWithTimeout(resource, options = {}) {
  const { timeout = 5000 } = options;
  
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  
  try {
    const response = await fetch(resource, {
      ...options,
      signal: controller.signal
    });
    clearTimeout(id);
    return response;
  } catch (error) {
    clearTimeout(id);
    throw error;
  }
}

export function formatTime(date) {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export async function copyToClipboard(text, setCopied) {
  try {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  } catch {
    const el = document.createElement('textarea')
    el.value = text
    document.body.appendChild(el)
    el.select()
    document.execCommand('copy')
    document.body.removeChild(el)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
}

export function Toast({ message }) {
  return <div className="toast"><span>✓</span>{message}</div>
}

export function Spinner({ size = 16 }) {
  return <div className="spinner" style={{ width: size, height: size }} />
}

export function ErrorBox({ msg }) {
  return msg ? <div className="error-box">⚠️ {msg}</div> : null
}

export function CodePanel({ title, icon, content, placeholder, placeholderIcon, copied, onCopy, lang = '' }) {
  return (
    <div className="code-panel">
      <div className="code-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="window-dots">
            <div className="dot-red" /><div className="dot-amber" /><div className="dot-green" />
          </div>
          <span>{icon} {title}</span>
        </div>
        {content && (
          <button className="copy-btn" onClick={onCopy}>
            {copied ? '✓ Copied!' : '📋 Copy'}
          </button>
        )}
      </div>
      <div className="code-panel-body">
        {content
          ? <pre>{content}</pre>
          : <div className="code-placeholder">
              <div className="code-placeholder-icon">{placeholderIcon || '📄'}</div>
              <span>{placeholder}</span>
            </div>
        }
      </div>
    </div>
  )
}
