import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { SalesRole } from '../types/salesHub';

export interface SalesHubSession {
  uid: string;
  name: string;
  /** Papel efetivo sendo visualizado agora. */
  role: SalesRole;
  /** Só quem é admin de verdade (`userData.admin`) pode trocar de visão: vendedor comum fica travado em 'vendedor'. */
  canSwitchRole: boolean;
  setRole: (role: SalesRole) => void;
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
  /** Vem de `userData.admin`: só uma conta admin real pode alternar entre as visões de papel. */
  isRealAdmin: boolean;
  children: React.ReactNode;
}

export function SalesHubSessionProvider({ uid, name, isRealAdmin, children }: SalesHubSessionProviderProps) {
  const [role, setRoleState] = useState<SalesRole>(isRealAdmin ? 'admin' : 'vendedor');

  const setRole = useCallback(
    (next: SalesRole) => {
      if (!isRealAdmin) return;
      setRoleState(next);
    },
    [isRealAdmin]
  );

  const value = useMemo<SalesHubSession>(
    () => ({
      uid,
      name,
      role,
      canSwitchRole: isRealAdmin,
      setRole,
      isVendedor: role === 'vendedor',
      isGestor: role === 'gestor',
      isAdmin: role === 'admin',
      canSeeAllSellers: role === 'gestor' || role === 'admin',
      canManageCatalog: role === 'admin',
    }),
    [uid, name, role, isRealAdmin, setRole]
  );

  return <SalesHubSessionContext.Provider value={value}>{children}</SalesHubSessionContext.Provider>;
}

export function useSalesHubSession(): SalesHubSession {
  const ctx = useContext(SalesHubSessionContext);
  if (!ctx) throw new Error('useSalesHubSession precisa estar dentro de SalesHubSessionProvider');
  return ctx;
}
