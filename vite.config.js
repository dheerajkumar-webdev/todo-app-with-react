import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative asset paths allow this app to work on GitHub Pages project URLs.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 3000, open: true },
});
