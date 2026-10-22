import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  server: {
    port: 16666,
  },
  resolve: {
    alias: {
      src: resolve(projectRoot, 'src'),
      '@': resolve(projectRoot, 'src'),
    },
  },
  plugins: [react()],
});

