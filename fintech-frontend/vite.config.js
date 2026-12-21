import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Mirrors the /api rewrite in vercel.json
    proxy: { '/api': 'http://localhost:5000' },
  },
})
