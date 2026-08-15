import React, { createContext, useContext, useMemo } from 'react';

interface SalesHubLayout {
  openMobileMenu: () => void;
}

const SalesHubLayoutContext = createContext<SalesHubLayout | null>(null);

interface SalesHubLayoutProviderProps {
  onOpenMobileMenu: () => void;
  children: React.ReactNode;
}

export function SalesHubLayoutProvider({ onOpenMobileMenu, children }: SalesHubLayoutProviderProps) {
  const value = useMemo<SalesHubLayout>(() => ({ openMobileMenu: onOpenMobileMenu }), [onOpenMobileMenu]);
  return <SalesHubLayoutContext.Provider value={value}>{children}</SalesHubLayoutContext.Provider>;
}

export function useSalesHubLayout(): SalesHubLayout {
  const ctx = useContext(SalesHubLayoutContext);
  if (!ctx) throw new Error('useSalesHubLayout precisa estar dentro de SalesHubLayoutProvider');
  return ctx;
}
