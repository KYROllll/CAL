import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative asset paths so the app works on GitHub Pages subpaths (e.g. /CAL/).
  base: './',
  plugins: [react(), tailwindcss()],
})
