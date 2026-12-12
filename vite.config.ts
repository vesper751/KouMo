import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: './',
  server: { watch: { ignored: ['**/src-tauri/**'] } },
  plugins: [react(), tailwindcss()],
})
