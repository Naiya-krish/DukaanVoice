import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Vite appends __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS as one literal host, so a
// comma-separated list is parsed here. Hostnames stay in the environment, never
// in this file.
const additionalAllowedHosts = (process.env.__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS ?? '')
  .split(',')
  .map((host) => host.trim())
  .filter(Boolean)

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    ...(additionalAllowedHosts.length > 0 ? { allowedHosts: additionalAllowedHosts } : {}),
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
  },
})
