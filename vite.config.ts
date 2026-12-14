import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    port: 5301,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 5302,
    strictPort: true,
  },
})
