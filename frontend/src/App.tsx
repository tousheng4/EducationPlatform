import React from 'react'
import { RouterProvider } from 'react-router-dom'
import { router } from './router'

/**
 * Root application component.
 * Routing is centralized in src/router/index.tsx.
 * i18n text is in src/i18n/zh-CN.ts.
 * Global styles are in src/styles/global.css (imported in main.tsx).
 */
const App: React.FC = () => {
  return <RouterProvider router={router} />
}

export default App
