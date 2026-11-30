import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ONBOARDING_CONTENT, type OnboardingContent } from '../content/onboarding';
import {
  getOnboarding,
  resetOnboarding,
  trackOnboardingEvent,
  updateOnboarding,
  type OnboardingEvent,
  type OnboardingPatch,
} from '../services/onboardingService';
import type { OnboardingView } from '../utils/onboarding';
import { useTranslation } from './useTranslation';

/*
 * Estado do onboarding compartilhado pelo site (boas-vindas, tour, checklist, dicas, menu de ajuda).
 * O progresso vive na TYTO.club-API; aqui só se guarda a última resposta dela e os pedidos de tela
 * (abrir tour, abrir perfil). O tour e as telas não conhecem regra de negócio: chamam estas ações.
 */

/** De onde o tour foi aberto: o fluxo de boas-vindas (grava conclusão) ou o menu de ajuda (só revê). */
export type TourSource = 'onboarding' | 'replay';

interface OnboardingContextValue {
  view: OnboardingView | null;
  content: OnboardingContent;
  update: (patch: OnboardingPatch) => Promise<OnboardingView | null>;
  reset: () => Promise<void>;
  refresh: () => void;
  track: (event: OnboardingEvent, step: string) => void;
  tourRequest: { source: TourSource; id: number } | null;
  startTour: (source: TourSource) => void;
  clearTourRequest: () => void;
  profileOpen: boolean;
  setProfileOpen: (open: boolean) => void;
  showChecklist: () => void;
}

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

const REFRESH_EVERY_MS = 15_000;
/** Último envio de cada evento+passo (fora do componente: sobrevive a remontagens). */
const lastTracked = new Map<string, number>();

export function OnboardingProvider({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const { locale } = useTranslation();
  const content = ONBOARDING_CONTENT[locale] ?? ONBOARDING_CONTENT.pt;
  const { pathname } = useLocation();
  const [view, setView] = useState<OnboardingView | null>(null);
  const [tourRequest, setTourRequest] = useState<{ source: TourSource; id: number } | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const lastFetch = useRef(0);

  const refresh = useCallback(() => {
    if (!enabled) return;
    lastFetch.current = Date.now();
    // Sem resposta da API, nada do onboarding aparece (o site segue normal).
    getOnboarding()
      .then(setView)
      .catch(() => undefined);
  }, [enabled]);

  useEffect(() => {
    if (enabled) refresh();
  }, [enabled, refresh]);

  // O checklist é conferido no servidor (perfil, missão): relê ao trocar de tela e ao voltar à aba.
  useEffect(() => {
    if (enabled && Date.now() - lastFetch.current > REFRESH_EVERY_MS) refresh();
  }, [pathname, enabled, refresh]);
  useEffect(() => {
    const onFocus = () => {
      if (Date.now() - lastFetch.current > REFRESH_EVERY_MS) refresh();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refresh]);

  const update = useCallback(
    async (patch: OnboardingPatch) => {
      try {
        const next = await updateOnboarding(patch);
        setView(next);
        return next;
      } catch {
        toast.error(content.errors.save);
        return null;
      }
    },
    [content.errors.save],
  );

  const reset = useCallback(async () => {
    try {
      setView(await resetOnboarding());
      toast.success(content.help.restartDone);
    } catch {
      toast.error(content.errors.save);
    }
  }, [content]);

  const value = useMemo<OnboardingContextValue>(
    () => ({
      // Sem membro logado (ou conta de Mercador), nada do onboarding aparece.
      view: enabled ? view : null,
      content,
      update,
      reset,
      refresh,
      track: (event, step) => {
        if (!enabled) return;
        // O mesmo evento do mesmo passo em menos de 2 s é repetição de render, não nova visita.
        const key = `${event}:${step}`;
        const now = Date.now();
        if ((lastTracked.get(key) ?? 0) > now - 2000) return;
        lastTracked.set(key, now);
        trackOnboardingEvent(event, step);
      },
      tourRequest,
      startTour: (source) => setTourRequest({ source, id: Date.now() }),
      clearTourRequest: () => setTourRequest(null),
      profileOpen,
      setProfileOpen: (open) => {
        setProfileOpen(open);
        if (!open) refresh();
      },
      showChecklist: () => {
        void update({ checklistDismissed: false });
      },
    }),
    [view, content, update, reset, refresh, enabled, tourRequest, profileOpen],
  );

  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}

const FALLBACK: OnboardingContextValue = {
  view: null,
  content: ONBOARDING_CONTENT.pt,
  update: async () => null,
  reset: async () => undefined,
  refresh: () => undefined,
  track: () => undefined,
  tourRequest: null,
  startTour: () => undefined,
  clearTourRequest: () => undefined,
  profileOpen: false,
  setProfileOpen: () => undefined,
  showChecklist: () => undefined,
};

/** Fora do provider (páginas públicas) tudo vira no-op: nada do onboarding aparece. */
// eslint-disable-next-line react-refresh/only-export-components
export function useOnboarding(): OnboardingContextValue {
  return useContext(OnboardingContext) ?? FALLBACK;
}
