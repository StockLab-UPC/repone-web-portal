import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [vue()],
    server: {
      port: 5173,
      // The browser calls /api on the dev server, which forwards it to the API Gateway.
      proxy: { '/api': { target: env.GATEWAY_URL || 'http://localhost:8080', changeOrigin: true } },
    },
  };
});
