import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Absolute site URL for canonical / Open Graph tags. On Vercel this falls back to
// the project's production domain automatically.
const siteUrl = (env) =>
  (
    env.VITE_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
    'http://localhost:3000'
  ).replace(/\/$/, '');

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const url = siteUrl(env);
  return {
    plugins: [
      react(),
      {
        name: 'site-url',
        transformIndexHtml: { order: 'pre', handler: (html) => html.replaceAll('__SITE_URL__', url) },
      },
    ],
    build: {
      sourcemap: false,
      target: 'es2020',
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            firebase: ['firebase/app', 'firebase/auth', 'firebase/database'],
          },
        },
      },
    },
    server: { port: 3000, host: true },
    preview: { port: 3000, host: true },
  };
});
