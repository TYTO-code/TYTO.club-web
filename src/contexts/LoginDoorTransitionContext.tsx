// TYTO.club
// Autor: Dayvid Santana
// Data: 27/08/2026
// Objetivo: Provider da transição de login (porta futurista) — instancia `useLoginDoorTransition`
// uma única vez, num nível acima das rotas, pra que o estado da animação (e o `navigate()` que ela
// dispara) sobreviva ao desmonte do componente de Login quando a rota troca pro Dashboard.

import React, { createContext, useContext } from 'react';
import {
  useLoginDoorTransition,
  type UseLoginDoorTransitionResult,
} from '../hooks/useLoginDoorTransition';
import LoginDoorTransition from '../components/LoginDoorTransition';
import { useTranslation } from '../hooks/useTranslation';
import type { LoginDoorPhase } from '../hooks/loginDoorTransitionMachine';

type LoginDoorTransitionApi = Pick<
  UseLoginDoorTransitionResult,
  'phase' | 'startAuthenticating' | 'beginTransition' | 'reportAuthError' | 'errorReason'
>;

const LoginDoorTransitionContext = createContext<LoginDoorTransitionApi | undefined>(undefined);

interface LoginDoorTransitionProviderProps {
  /** O Dashboard (ou MerchantDashboard) por trás da porta já tem dados suficientes pra ser revelado. */
  contentReady: boolean;
  /** Rota SPA pra onde navegar assim que a porta fechar cobrindo a tela toda. */
  navigateTo: string;
  children: React.ReactNode;
}

function announcementFor(
  phase: LoginDoorPhase,
  contentReady: boolean,
  t: ReturnType<typeof useTranslation>['t']
): string {
  switch (phase) {
    case 'authenticating':
      return t.login.authenticating;
    case 'authorized':
    case 'expanding':
      return t.login.accessGranted;
    case 'readyToOpen':
      return contentReady ? t.login.accessGranted : t.login.loadingSystem;
    case 'error':
      return t.login.transitionError;
    default:
      return '';
  }
}

export function LoginDoorTransitionProvider({
  contentReady,
  navigateTo,
  children,
}: LoginDoorTransitionProviderProps) {
  const {
    phase,
    cardRect,
    startAuthenticating,
    beginTransition,
    reportAuthError,
    errorReason,
    notifyExpandComplete,
    notifyOpenComplete,
  } = useLoginDoorTransition({ contentReady, navigateTo });
  const { t } = useTranslation();

  const api: LoginDoorTransitionApi = {
    phase,
    startAuthenticating,
    beginTransition,
    reportAuthError,
    errorReason,
  };

  // O caso "conteúdo nunca ficou pronto" (`errorReason === 'content-timeout'`) mantém a camada
  // montada mesmo em fase "error" — a porta já está fechada cobrindo a tela, e é ali que mora o
  // botão de "tentar novamente"; sem isso o usuário veria o Dashboard sem dados por trás da porta.
  const overlayVisible =
    phase === 'expanding' ||
    phase === 'readyToOpen' ||
    phase === 'opening' ||
    (phase === 'error' && errorReason === 'content-timeout');

  return (
    <LoginDoorTransitionContext.Provider value={api}>
      {children}
      {overlayVisible && (
        <LoginDoorTransition
          phase={phase}
          cardRect={cardRect}
          contentReady={contentReady}
          onExpandComplete={notifyExpandComplete}
          onOpenComplete={notifyOpenComplete}
        />
      )}
      {/* Anúncio de status pra leitor de tela — independente da camada visual, cobre também as
          fases (authenticating/authorized/error) que não têm overlay fullscreen próprio. */}
      <p aria-live="polite" className="sr-only">
        {announcementFor(phase, contentReady, t)}
      </p>
    </LoginDoorTransitionContext.Provider>
  );
}

/** Consumido pelo `Login.tsx` — não realiza autenticação, só reage ao resultado dela. */
export function useLoginDoorTransitionApi(): LoginDoorTransitionApi {
  const context = useContext(LoginDoorTransitionContext);

  if (!context) {
    throw new Error('useLoginDoorTransitionApi deve ser usado dentro de <LoginDoorTransitionProvider>.');
  }

  return context;
}
