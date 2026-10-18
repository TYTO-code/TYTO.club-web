import React, { createContext, useContext, useMemo } from 'react';
import type { SalesRole } from '../types/salesHub';

export interface SalesHubSession {
  uid: string;
  name: string;
  /** Papel de uso real da conta — sem visão de pré-visualização/demo, só o que a conta realmente é. */
  role: SalesRole;
  isVendedor: boolean;
  isGestor: boolean;
  isAdmin: boolean;
  /** Gestor ou admin: enxerga todos os vendedores, não só os próprios negócios. */
  canSeeAllSellers: boolean;
  /** Só admin: gerencia catálogo, comissões e materiais. */
  canManageCatalog: boolean;
}

const SalesHubSessionContext = createContext<SalesHubSession | null>(null);

interface SalesHubSessionProviderProps {
  uid: string;
  name: string;
  /** Vem de `userData.admin`: a única fonte real de papel nesta versão (sem troca de visão). */
  isRealAdmin: boolean;
  children: React.ReactNode;
}

export function SalesHubSessionProvider({ uid, name, isRealAdmin, children }: SalesHubSessionProviderProps) {
  // 'gestor' não tem sinal real na conta ainda (só existia na visão de pré-visualização removida) —
  // por ora todo mundo é 'vendedor' ou, se admin de verdade, 'admin'.
  const role: SalesRole = isRealAdmin ? 'admin' : 'vendedor';

  const value = useMemo<SalesHubSession>(
    () => ({
      uid,
      name,
      role,
      isVendedor: !isRealAdmin,
      isGestor: false,
      isAdmin: isRealAdmin,
      canSeeAllSellers: isRealAdmin,
      canManageCatalog: isRealAdmin,
    }),
    [uid, name, role, isRealAdmin]
  );

  return <SalesHubSessionContext.Provider value={value}>{children}</SalesHubSessionContext.Provider>;
}

export function useSalesHubSession(): SalesHubSession {
  const ctx = useContext(SalesHubSessionContext);
  if (!ctx) throw new Error('useSalesHubSession precisa estar dentro de SalesHubSessionProvider');
  return ctx;
}
