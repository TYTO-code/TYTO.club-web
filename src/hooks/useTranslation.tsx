'use client';

import React, { createContext, useContext, useMemo } from 'react';
import { useUserData } from './useUserData'; // Ajuste o caminho se necessário
import { translations, TranslationType } from '../config/locales';

interface LanguageContextProps {
  t: TranslationType;
  locale: 'pt' | 'en';
}

// 💡 A LINHA QUE ESTAVA FALTANDO ESTÁ AQUI:
const LanguageContext = createContext<LanguageContextProps | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const { userData } = useUserData();

  const value = useMemo(() => {
    const locale: 'pt' | 'en' = userData?.locale === 'pt' ? 'pt' : 'en';
    return {
      t: translations[locale],
      locale
    };
  }, [userData?.locale]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  // Aqui ele consome o Contexto criado lá em cima
  const context = useContext(LanguageContext);
  
  if (!context) {
    return { t: translations.en, locale: 'en' as const };
  }
  
  return context;
}