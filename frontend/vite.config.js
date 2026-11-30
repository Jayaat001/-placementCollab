import react from '@vitejs/plugin-react'
import { configDefaults, defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.js'],
    css: false,
    // Playwright specs live in e2e/ and must not be collected by Vitest
    exclude: [...configDefaults.exclude, 'e2e/**', 'e2e-report/**', 'e2e-results/**', 'test-results/**'],
  },
})
