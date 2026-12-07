import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Explicit allow-list of dev hostnames (no wildcard, no `true`).
  const allowedHosts = (env.DEV_ALLOWED_HOSTS || 'localhost,company-a.localhost,company-b.localhost')
    .split(',').map((h) => h.trim()).filter(Boolean);

  return {
    plugins: [react(), tailwindcss()],
    server: {
      host: '127.0.0.1', // loopback only; *.localhost resolves here
      port: 5173,
      strictPort: true, // CORS origins on the backend depend on this exact port
      allowedHosts,
    },
    preview: { host: '127.0.0.1', port: 4173, strictPort: true, allowedHosts },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.js'],
    },
  };
});
