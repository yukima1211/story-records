import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // relative asset paths: the same build runs at / locally and at /story-records/ on GitHub Pages
  base: './',
  server: { port: 5178 },
});
