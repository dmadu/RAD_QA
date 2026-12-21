import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Dev-only proxy: forwards /api to the Sails backend so the SPA keeps the
// same-origin model used by nginx in production (no CORS required).
const BACKEND_DEV_URL = 'http://localhost:1337';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: BACKEND_DEV_URL,
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true,
  },
});
