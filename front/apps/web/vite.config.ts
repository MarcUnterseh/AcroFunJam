import react from '@vitejs/plugin-react';
import { toCssVariables } from '@acrofunjam/ui-tokens/css';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

// In development the API is reached through the Vite proxy (same origin, no CORS, session cookie — ADR 0011).
const apiTarget = process.env.API_PROXY_TARGET ?? 'http://localhost:5252';

/** Exposes the design tokens as CSS variables through the "virtual:tokens.css" module (ADR 0012). */
const designTokens = (): Plugin => {
  const id = 'virtual:tokens.css';
  return {
    name: 'acrofunjam-design-tokens',
    resolveId: (source) => (source === id ? `\0${id}` : undefined),
    load: (resolved) => (resolved === `\0${id}` ? toCssVariables() : undefined),
  };
};

export default defineConfig({
  plugins: [react(), designTokens()],
  // Pre-bundled and warmed up at start: the first pages do not wait for a re-optimisation (the e2e runs use a build).
  optimizeDeps: {
    include: ['react', 'react-dom/client', 'react-router', '@tanstack/react-query', 'openapi-fetch'],
  },
  server: {
    port: 5173,
    strictPort: true,
    warmup: { clientFiles: ['./src/main.tsx'] },
    // Anchored, so that pages of the site such as /catalogue or /membres are not sent to the API.
    proxy: {
      '^/catalog/': apiTarget,
      '^/contribution/': apiTarget,
      '^/flow-generation/': apiTarget,
      '^/identity/': apiTarget,
      '^/repertoire(/|$)': apiTarget,
      '^/me$': apiTarget,
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
    // Under the load of the whole front suite, a test that waits for several pages (findBy*: 5 s each, setup.ts)
    // needs more than the default 5 s.
    testTimeout: 20_000,
  },
});
