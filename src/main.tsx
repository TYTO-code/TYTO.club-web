import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import './index.css'
import './styles/base.scss'
import './styles/seasons/index.scss'
import './styles/events/index.scss'
import { LanguageProvider } from './hooks/useTranslation'
import { AlertModalProvider } from './components/AlertModalProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <AlertModalProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </AlertModalProvider>
    </LanguageProvider>
  </StrictMode>,
)
