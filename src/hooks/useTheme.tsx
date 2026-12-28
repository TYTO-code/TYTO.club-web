'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_THEME_ID, THEMES, getTheme, type ThemeDefinition, type ThemeId } from '../config/themes';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../services/firebase';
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

/** Chave por conta: o tema é de quem o escolheu, não do navegador. Sem login = tema padrão, sem gravar. */
function userKey(base: string, uid: string): string {
  return `${base}:${uid}`;
}

function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // localStorage indisponível (modo privado): vale nesta sessão, só não persiste.
  }
}

function readThemeId(uid: string | null): ThemeId {
  if (!uid) return DEFAULT_THEME_ID;
  const stored = readStored(userKey(STORAGE_KEY, uid));
  return THEMES.some((theme) => theme.id === stored) ? (stored as ThemeId) : DEFAULT_THEME_ID;
}

function readMedievalNav(uid: string | null): MedievalNavStyle {
  return parseMedievalNavStyle(uid ? readStored(userKey(MEDIEVAL_NAV_KEY, uid)) : null);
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
  const [uid, setUid] = useState<string | null>(null);
  const [themeId, setThemeIdState] = useState<ThemeId>(DEFAULT_THEME_ID);
  const [medievalNav, setMedievalNavState] = useState<MedievalNavStyle>(() => parseMedievalNavStyle(null));

  // Ao trocar de conta (ou sair), carrega o tema daquela conta; sem login volta ao padrão.
  useEffect(() => {
    return onAuthStateChanged(auth, (user) => {
      const nextUid = user?.uid ?? null;
      setUid(nextUid);
      setThemeIdState(readThemeId(nextUid));
      setMedievalNavState(readMedievalNav(nextUid));
    });
  }, []);

  useEffect(() => {
    applyThemeToDocument(getTheme(themeId));
  }, [themeId]);

  useEffect(() => {
    document.documentElement.dataset.medievalNav = medievalNav;
  }, [medievalNav]);

  const setThemeId = useCallback(
    (id: ThemeId) => {
      setThemeIdState(id);
      if (uid) writeStored(userKey(STORAGE_KEY, uid), id);
    },
    [uid]
  );

  const setMedievalNav = useCallback(
    (style: MedievalNavStyle) => {
      setMedievalNavState(style);
      if (uid) writeStored(userKey(MEDIEVAL_NAV_KEY, uid), style);
    },
    [uid]
  );

  const value = useMemo<ThemeContextProps>(
    () => ({ themeId, theme: getTheme(themeId), themes: THEMES, setThemeId, medievalNav, setMedievalNav }),
    [themeId, setThemeId, medievalNav, setMedievalNav]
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
