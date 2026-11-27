import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { loadTheme } from './lib/preferences.ts'
import './index.css'
import App from './App.tsx'

document.documentElement.dataset.theme = loadTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
