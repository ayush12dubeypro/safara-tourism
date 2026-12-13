import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(() => {
  const apiTarget = process.env.SAFETY_API_URL || 'http://127.0.0.1:5174';
  const aiAgentTarget = process.env.AI_AGENT_URL || 'http://127.0.0.1:5180';

  return {
    plugins: [react()],
    server: {
      host: 'localhost',
      port: 5173,
      headers: { 'Permissions-Policy': 'geolocation=(self), microphone=(self), camera=(self)' },
      proxy: {
        '/api/agent': aiAgentTarget,
        '/api': apiTarget,
        '/socket.io': { target: apiTarget, ws: true },
      },
    },
    build: { sourcemap: true },
  };
});
