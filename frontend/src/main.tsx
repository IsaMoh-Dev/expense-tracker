import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

/**
 * REACT ENTRY POINT
 *
 * ReactDOM.createRoot() — React 18's new concurrent root API.
 * Mounts the React application into the <div id="root"> in index.html.
 *
 * React.StrictMode → wraps the app in development mode only.
 *   It intentionally double-renders components to help detect:
 *   - Side effects in render functions
 *   - Deprecated API usage
 *   - Unexpected state mutations
 *   (Has no effect in production build)
 */
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
