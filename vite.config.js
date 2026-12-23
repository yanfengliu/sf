import { defineConfig } from 'vite';
// Hot reload is off: a reload means fetching the whole city again, and several capture browsers share this server.
export default defineConfig({
  server: { port: 5210, strictPort: true, hmr: false, watch: { ignored: ['**/data/**', '**/.cache/**', '**/tools/**', '**/docs/**'] } },
  preview: { port: 5211, strictPort: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
  worker: { format: 'es' }, // the helpers bring in their own parts as they need them
});
