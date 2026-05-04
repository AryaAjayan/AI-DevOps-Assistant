import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',   // Required to be reachable inside Docker
    port: 5173,
    watch: {
      usePolling: true, // Required for volume mounts on Windows/WSL
    },
    proxy: {
      '/auth':     { target: 'http://backend:8000', changeOrigin: true },
      '/chat':     { target: 'http://backend:8000', changeOrigin: true },
      '/logs':     { target: 'http://backend:8000', changeOrigin: true },
      '/docker':   { target: 'http://backend:8000', changeOrigin: true },
      '/cicd':     { target: 'http://backend:8000', changeOrigin: true },
      '/cloud':    { target: 'http://backend:8000', changeOrigin: true },
      '/security': { target: 'http://backend:8000', changeOrigin: true },
      '/ws':       { target: 'http://backend:8000', changeOrigin: true, ws: true },
      '/metrics':  { target: 'http://backend:8000', changeOrigin: true },
      '/api':      { target: 'http://backend:8000', changeOrigin: true },
      '/docs':     { target: 'http://backend:8000', changeOrigin: true },
    },
  },
})
