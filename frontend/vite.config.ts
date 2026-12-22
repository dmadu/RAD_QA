/// <reference types="vitest" />
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const e2eMock = env.VITE_E2E_AUTH_MOCK === 'true' ? 'true' : 'false';
  return {
    plugins: [react()],
    // Static literal so Rollup can dead-code-eliminate the e2e auth mock.
    define: {
      'import.meta.env.VITE_E2E_AUTH_MOCK': JSON.stringify(e2eMock),
    },
    server: {
      proxy: { '/api': 'http://localhost:1337' },
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./src/setupTests.ts'],
      include: ['src/**/*.{test,spec}.{ts,tsx}'],
      exclude: ['node_modules/**', 'dist/**', 'dist-e2e/**', 'e2e/**'],
    },
  };
});
