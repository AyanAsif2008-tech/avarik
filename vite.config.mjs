import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `npm run dev` runs the API on :4000 and Vite on :5173; /api is proxied so cookies stay same-origin.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:4000' } },
  build: { outDir: 'dist', chunkSizeWarningLimit: 900 },
});
