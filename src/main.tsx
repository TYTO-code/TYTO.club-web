import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import './index.css'
import './styles/global/componentes.css'
import './styles/global/papel.css'
import './styles/base.scss'
import './styles/seasons/index.scss'
import './styles/events/index.scss'
import { LanguageProvider } from './hooks/useTranslation'
import { AlertModalProvider } from './components/AlertModalProvider'
import { ThemeProvider } from './hooks/useTheme'
import { SoundProvider } from './hooks/useSound'
import { ModalScrollLock } from './hooks/useModalScrollLock'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <LanguageProvider>
        <AlertModalProvider>
          <SoundProvider>
            <ModalScrollLock>
              <BrowserRouter>
                <App />
              </BrowserRouter>
            </ModalScrollLock>
          </SoundProvider>
        </AlertModalProvider>
      </LanguageProvider>
    </ThemeProvider>
  </StrictMode>,
)
