import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'

// Ant Design uses window.matchMedia for responsiveObserver in jsdom.
// Provide a minimal implementation to avoid runtime crashes.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
})

// AntD/our pages may call scrollIntoView in effects; jsdom doesn't implement it by default.
if (!('scrollIntoView' in HTMLElement.prototype)) {
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
    writable: true,
    value: () => {},
  })
}

afterEach(() => {
  localStorage.clear()
})
