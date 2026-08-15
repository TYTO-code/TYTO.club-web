import React, { createContext, useContext, useMemo } from 'react';

interface ResearchLabLayout {
  openMobileMenu: () => void;
}

const ResearchLabLayoutContext = createContext<ResearchLabLayout | null>(null);

interface ResearchLabLayoutProviderProps {
  onOpenMobileMenu: () => void;
  children: React.ReactNode;
}

export function ResearchLabLayoutProvider({ onOpenMobileMenu, children }: ResearchLabLayoutProviderProps) {
  const value = useMemo<ResearchLabLayout>(() => ({ openMobileMenu: onOpenMobileMenu }), [onOpenMobileMenu]);
  return <ResearchLabLayoutContext.Provider value={value}>{children}</ResearchLabLayoutContext.Provider>;
}

export function useResearchLabLayout(): ResearchLabLayout {
  const ctx = useContext(ResearchLabLayoutContext);
  if (!ctx) throw new Error('useResearchLabLayout precisa estar dentro de ResearchLabLayoutProvider');
  return ctx;
}
