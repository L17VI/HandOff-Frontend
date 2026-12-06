import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

const root = document.documentElement

document.addEventListener('pointerdown', () => root.setAttribute('data-pointer-focus', ''), {
  capture: true,
  passive: true,
})

document.addEventListener(
  'keydown',
  (event) => {
    if (event.key === 'Tab') {
      root.removeAttribute('data-pointer-focus')
    }
  },
  { capture: true },
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
