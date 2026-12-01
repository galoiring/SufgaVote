import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // REACT_APP_ kept so the existing Netlify REACT_APP_API_URL variable keeps working
  envPrefix: ['VITE_', 'REACT_APP_'],
  server: { port: 5173, host: true },
  build: { outDir: 'build', sourcemap: false },
});
