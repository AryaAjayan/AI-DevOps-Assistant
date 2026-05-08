import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const BACKEND_URL = process.env.BACKEND_URL || 'http://127.0.0.1:8000'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',   // Required to be reachable inside Docker
    port: 5173,
    watch: {
      usePolling: true, // Required for volume mounts on Windows/WSL
    },
    proxy: {
      '/auth':     { target: BACKEND_URL, changeOrigin: true },
      '/chat':     { target: BACKEND_URL, changeOrigin: true },
      '/logs':     { target: BACKEND_URL, changeOrigin: true },
      '/docker':   { target: BACKEND_URL, changeOrigin: true },
      '/cicd':     { target: BACKEND_URL, changeOrigin: true },
      '/cloud':    { target: BACKEND_URL, changeOrigin: true },
      '/security': { target: BACKEND_URL, changeOrigin: true },
      '/ws':       { target: BACKEND_URL, changeOrigin: true, ws: true },
      '/metrics':  { target: BACKEND_URL, changeOrigin: true },
      '/api':      { target: BACKEND_URL, changeOrigin: true },
      '/docs':     { target: BACKEND_URL, changeOrigin: true },
    },
  },
})
