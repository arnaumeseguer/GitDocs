import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const backend = 'http://localhost:8000'

export default defineConfig({
  plugins: [react()],
  server: {
    // During development these paths go to the FastAPI backend.
    proxy: {
      '/api': backend,
      '/github': backend,
    },
  },
})
