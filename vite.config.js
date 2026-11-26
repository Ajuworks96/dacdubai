import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const WP_TARGET = process.env.VITE_WP_BASE_URL || 'https://dacdubai.com';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/wp-json': {
        target: WP_TARGET,
        changeOrigin: true,
        secure: true,
      },
    },
  },
});
