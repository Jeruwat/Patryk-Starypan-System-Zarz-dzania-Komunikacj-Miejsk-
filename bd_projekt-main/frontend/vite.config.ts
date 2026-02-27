import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  server: {
    host: true,
    port: 5173,
    allowedHosts: [
      'localhost',
      'lumbar-rosamond-imbalancedly.ngrok-free.dev'
    ],
    watch: {
      usePolling: true,
    }
  },
  plugins: [react()],
})
