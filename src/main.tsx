import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import './index.css'
import { applyReducedMotion } from './lib/portal.ts'
import { WealthProvider } from './wealth.tsx'

applyReducedMotion()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <WealthProvider>
        <App />
      </WealthProvider>
    </BrowserRouter>
  </StrictMode>,
)
