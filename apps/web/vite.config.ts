import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4175',
        changeOrigin: true,
      },
      '/remote': {
        target: 'http://127.0.0.1:4175',
        changeOrigin: true,
      },
      '/mcp': {
        target: 'http://127.0.0.1:4175',
        changeOrigin: true,
      },
    },
  },
});
