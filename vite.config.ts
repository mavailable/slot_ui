import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite configuration for the slot machine UI.  This uses the React
// plugin to enable fast refresh during development and to properly
// handle TypeScript and JSX files.  No additional configuration is
// required because the application is a single‑page kiosk with a
// fixed 1920×1080 viewport.
export default defineConfig({
  plugins: [react()],
  build: {
    // Prevent Vite from trying to split chunks; a single bundle
    // simplifies kiosk deployment on a Raspberry Pi.
    rollupOptions: {
      output: {
        manualChunks: () => 'everything'
      }
    },
    outDir: 'dist',
    emptyOutDir: true
  }
});