import '@testing-library/jest-dom/vitest'
import { afterEach, beforeAll } from 'vitest'
import { cleanup, configure } from '@testing-library/react'

// Lazy-loaded pages (and Recharts) can take a moment on first import.
configure({ asyncUtilTimeout: 5000 })
import api from '../services/api'

// Never hit the network: any service call that a test forgot to mock fails fast.
beforeAll(() => {
  api.defaults.adapter = () => Promise.reject(new Error('Network access is disabled in tests'))
})

// jsdom lacks these browser APIs used by Recharts / scrolling / printing.
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}
if (!window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => false,
  })
}
window.scrollTo = () => {}
window.print = window.print || (() => {})

afterEach(() => {
  cleanup()
  localStorage.clear()
})
