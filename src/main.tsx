import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import './index.css'
import { LanguageProvider } from './hooks/useTranslation'
import { AlertModalProvider } from './components/AlertModalProvider'
import { ThemeProvider } from './hooks/useTheme'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <LanguageProvider>
        <AlertModalProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </AlertModalProvider>
      </LanguageProvider>
    </ThemeProvider>
  </StrictMode>,
)
