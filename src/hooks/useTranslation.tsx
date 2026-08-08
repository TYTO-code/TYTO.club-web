'use client';

import React, { createContext, useContext, useMemo } from 'react';
import { useUserData } from './useUserData';
import { translations, TranslationType } from '../config/locales';

export type Locale = 'pt' | 'en' | 'es';

interface LanguageContextProps {
  t: TranslationType;
  locale: Locale;
}

const LanguageContext = createContext<LanguageContextProps | undefined>(undefined);

const resolveLocale = (userLocale?: string | null): Locale => {
  const explicit = userLocale?.toLowerCase();
  if (explicit?.startsWith('pt')) return 'pt';
  if (explicit?.startsWith('es')) return 'es';

  if (typeof navigator !== 'undefined') {
    const browserLocale = navigator.language?.toLowerCase();
    if (browserLocale?.startsWith('pt')) return 'pt';
    if (browserLocale?.startsWith('es')) return 'es';
  }

  return 'en';
};

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const { userData } = useUserData();

  const value = useMemo(() => {
    const locale = resolveLocale(userData?.locale);

    return {
      t: translations[locale],
      locale,
    };
  }, [userData?.locale]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(LanguageContext);

  if (!context) {
    return {
      t: translations.en,
      locale: 'en' as Locale,
    };
  }

  return context;
}