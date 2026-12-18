'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_THEME_ID, THEMES, getTheme, type ThemeDefinition, type ThemeId } from '../config/themes';
import { parseMedievalNavStyle, type MedievalNavStyle } from '../utils/medievalNav';

const STORAGE_KEY = 'tyto:theme';
const MEDIEVAL_NAV_KEY = 'tyto:medieval-nav';

interface ThemeContextProps {
  themeId: ThemeId;
  theme: ThemeDefinition;
  themes: ThemeDefinition[];
  setThemeId: (id: ThemeId) => void;
  /** Estilo da Navbar no Tema Medieval (madeira, ferro ou estandarte). */
  medievalNav: MedievalNavStyle;
  setMedievalNav: (style: MedievalNavStyle) => void;
}

const ThemeContext = createContext<ThemeContextProps | undefined>(undefined);

function readStoredThemeId(): ThemeId {
  if (typeof window === 'undefined') return DEFAULT_THEME_ID;

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return THEMES.some((theme) => theme.id === stored) ? (stored as ThemeId) : DEFAULT_THEME_ID;
  } catch {
    return DEFAULT_THEME_ID;
  }
}

function readStoredMedievalNav(): MedievalNavStyle {
  if (typeof window === 'undefined') return parseMedievalNavStyle(null);
  try {
    return parseMedievalNavStyle(window.localStorage.getItem(MEDIEVAL_NAV_KEY));
  } catch {
    return parseMedievalNavStyle(null);
  }
}

/** Escreve os tokens do tema como custom properties no <html>, pra todo o CSS/Tailwind enxergar. */
function applyThemeToDocument(theme: ThemeDefinition): void {
  const root = document.documentElement;

  root.dataset.theme = theme.id;

  root.style.setProperty('--color-background', theme.colors.background);
  root.style.setProperty('--color-surface', theme.colors.surface);
  root.style.setProperty('--color-border', theme.colors.border);
  root.style.setProperty('--color-text-primary', theme.colors.textPrimary);
  root.style.setProperty('--color-text-secondary', theme.colors.textSecondary);
  root.style.setProperty('--color-text-muted', theme.colors.textMuted);
  root.style.setProperty('--color-accent', theme.colors.accent);
  root.style.setProperty('--color-accent-secondary', theme.colors.accentSecondary);
  root.style.setProperty('--color-on-accent', theme.colors.onAccent);
  root.style.setProperty('--color-success', theme.colors.success);
  root.style.setProperty('--color-warning', theme.colors.warning);
  root.style.setProperty('--color-danger', theme.colors.danger);
  root.style.setProperty('--color-info', theme.colors.info);

  root.style.setProperty('--font-sans', theme.fonts.sans);
  root.style.setProperty('--font-heading', theme.fonts.heading);
  root.style.setProperty('--font-mono', theme.fonts.mono);
  root.style.setProperty('--font-dracma', theme.fonts.dracma);

  root.style.setProperty('--pattern-background-image', theme.pattern.backgroundImage);
  root.style.setProperty('--pattern-background-size', theme.pattern.backgroundSize);
  root.style.setProperty('--pattern-background-position', theme.pattern.backgroundPosition ?? '0 0');
  root.style.setProperty('--pattern-opacity', theme.pattern.opacity);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeIdState] = useState<ThemeId>(() => readStoredThemeId());

  useEffect(() => {
    applyThemeToDocument(getTheme(themeId));

    try {
      window.localStorage.setItem(STORAGE_KEY, themeId);
    } catch {
      // localStorage indisponível (modo privado, por exemplo) — troca de tema
      // continua funcionando nesta sessão, só não persiste entre recargas.
    }
  }, [themeId]);

  const [medievalNav, setMedievalNav] = useState<MedievalNavStyle>(() => readStoredMedievalNav());

  useEffect(() => {
    document.documentElement.dataset.medievalNav = medievalNav;
    try {
      window.localStorage.setItem(MEDIEVAL_NAV_KEY, medievalNav);
    } catch {
      // Mesmo caso do tema: vale nesta sessão, só não persiste.
    }
  }, [medievalNav]);

  const setThemeId = useCallback((id: ThemeId) => {
    setThemeIdState(id);
  }, []);

  const value = useMemo<ThemeContextProps>(
    () => ({ themeId, theme: getTheme(themeId), themes: THEMES, setThemeId, medievalNav, setMedievalNav }),
    [themeId, setThemeId, medievalNav]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextProps {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useTheme precisa ser usado dentro de um <ThemeProvider>.');
  }

  return context;
}
