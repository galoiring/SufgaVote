import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Per-contest page title and link preview, set with VITE_SITE_TITLE / VITE_SITE_DATE at build time
const siteMeta = (env) => ({
  name: 'site-meta',
  transformIndexHtml: (html) => html
    .replaceAll('%SITE_TITLE%', env.VITE_SITE_TITLE || 'תחרות הסופגניות 2026')
    .replaceAll('%SITE_DATE%', env.VITE_SITE_DATE || '13.12.2026'),
});

export default defineConfig(({ mode }) => ({
  plugins: [react(), siteMeta(loadEnv(mode, process.cwd(), 'VITE_'))],
  // REACT_APP_ kept so the existing Netlify REACT_APP_API_URL variable keeps working
  envPrefix: ['VITE_', 'REACT_APP_'],
  server: { port: 5173, host: true },
  build: { outDir: 'build', sourcemap: false },
}));
