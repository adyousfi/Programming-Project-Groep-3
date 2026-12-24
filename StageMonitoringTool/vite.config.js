import { defineConfig } from 'vite';

export default defineConfig({
  server: {
        // C3.1 Security headers for the frontend during development
    headers: {
      'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ws://localhost:*; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
      'X-Frame-Options': 'SAMEORIGIN',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    },
    proxy: {
      '/api': { target: 'http://localhost:3000', changeOrigin: true, secure: false },
      '/login': { target: 'http://localhost:3000', changeOrigin: true, secure: false, bypass: (req) => { if (req.method === 'GET') return '/index.html'; } },
      '/logout': { target: 'http://localhost:3000', changeOrigin: true, secure: false },
      '/me': { target: 'http://localhost:3000', changeOrigin: true, secure: false },
      '/select-user': { target: 'http://localhost:3000', changeOrigin: true, secure: false },
      '/create-user': { target: 'http://localhost:3000', changeOrigin: true, secure: false },
      '/update-user': { target: 'http://localhost:3000', changeOrigin: true, secure: false },
      '/toggle-user-active': { target: 'http://localhost:3000', changeOrigin: true, secure: false },
      '/delete-user': { target: 'http://localhost:3000', changeOrigin: true, secure: false },
      '/select-stage': { target: 'http://localhost:3000', changeOrigin: true, secure: false },
      '/update-stage': { target: 'http://localhost:3000', changeOrigin: true, secure: false },
      '/select-docent': { target: 'http://localhost:3000', changeOrigin: true, secure: false },
      '/set-password': { target: 'http://localhost:3000', changeOrigin: true, secure: false },
    },
  },
});
