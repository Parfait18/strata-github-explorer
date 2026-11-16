import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/index.css'
import App from '@/App'
import { applyTheme, resolveInitialTheme } from '@/hooks/useTheme'

// Apply the theme before the first render. An inline <script> in index.html
// would avoid any flash too, but the CSP forbids inline scripts.
applyTheme(resolveInitialTheme())

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element in index.html')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
