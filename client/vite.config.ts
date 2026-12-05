import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// Sub-path the app is served from. '/' locally; '/GBV-report/' on GitHub Pages
// (set by the deploy workflow).
const base = process.env.VITE_BASE || '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Smart Calc',
        short_name: 'Smart Calc',
        description: 'Everyday utility calculator',
        theme_color: '#1e293b',
        background_color: '#0f172a',
        display: 'standalone',
        start_url: base,
        scope: base,
      },
    }),
  ],
});