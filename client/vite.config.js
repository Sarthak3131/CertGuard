import { resolve } from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const envDir = resolve(process.cwd(), '..');
  const { VITE_API_PROXY_TARGET } = loadEnv(mode, envDir, '');

  return {
    envDir,
    plugins: [react()],
    server: {
      proxy: {
        '/api': VITE_API_PROXY_TARGET || 'http://localhost:3000',
      },
    },
  };
});
