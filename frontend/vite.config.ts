/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, strictPort: true },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // A fixed, non-routable test host: tests never depend on a developer's .env.
    env: { VITE_API_URL: 'http://engine.test/api' },
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
