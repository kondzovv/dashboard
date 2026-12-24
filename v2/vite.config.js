import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: '../app', emptyOutDir: true, chunkSizeWarningLimit: 1200,
    // Firebase changes rarely: its own chunk stays cached across app deploys.
    rolldownOptions: { output: { advancedChunks: { groups: [{ name: 'firebase', test: /node_modules[\\/]@?firebase/ }, { name: 'vendor', test: /node_modules[\\/](react|react-dom|scheduler|motion|framer-motion|motion-dom|motion-utils)[\\/]/ }] } } },
  },
});
