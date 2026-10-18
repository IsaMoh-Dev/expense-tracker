import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * VITE CONFIGURATION
 *
 * Vite is the build tool + dev server for the React frontend.
 * It's much faster than webpack because it uses native ES modules.
 *
 * server.proxy → during development, forwards API calls to Spring Boot.
 *   When React code calls '/api/categories', Vite's dev server
 *   forwards it to 'http://localhost:8080/api/categories'.
 *
 *   This is an ALTERNATIVE to CORS for development — but we have
 *   both configured so you can see how each works.
 *   In production you'd use nginx or a gateway for proxying.
 */
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Any request starting with /api gets forwarded to Spring Boot
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
})
