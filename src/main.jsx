import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { Analytics } from '@vercel/analytics/react'
import App from './App.jsx'
import { ErrorBoundary } from './components/UI/ErrorBoundary.jsx'
import { reloadOnceForChunkError } from './utils/lazyWithRetry.js'

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault()
  reloadOnceForChunkError()
})

ReactDOM.createRoot(document.getElementById('root')).render(
  <ErrorBoundary onGoHome={() => window.location.assign('/')}>
    <HelmetProvider>
      <BrowserRouter>
        <App />
        <Analytics beforeSend={(event) => (event.url?.includes('/admin') ? null : event)} />
      </BrowserRouter>
    </HelmetProvider>
  </ErrorBoundary>
)