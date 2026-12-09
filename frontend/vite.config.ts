import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Gemini Live token server (didi-ui-practice/server); keeps the browser same-origin, no CORS.
    proxy: { '/live': 'http://127.0.0.1:8787' },
  },
})
