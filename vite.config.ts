/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { apiPlugin } from './server/apiPlugin.ts';

export default defineConfig(({ mode }) => {
  // Read in Node only. Nothing here is bundled into browser code.
  const env = loadEnv(mode, process.cwd(), '');
  const port = Number(env.PORT ?? process.env.PORT ?? 5180);
  const dataFile = env.DATA_FILE ?? process.env.DATA_FILE ?? 'data/db.json';

  return {
    // The API is served by the same server as the UI (dev and preview), so the app runs on one port.
    plugins: [react(), apiPlugin({ dataFile })],
    server: { port, strictPort: true },
    preview: { port, strictPort: true },
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.ts'],
      setupFiles: ['./src/test/setup.ts'],
    },
  };
});
