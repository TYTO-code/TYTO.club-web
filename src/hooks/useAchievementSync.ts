import { useEffect } from 'react';
import type { User } from 'firebase/auth';
import { syncAchievements } from '../services/achievementService';
import { playSound } from '../audio/soundManager';

/** Intervalo mínimo entre duas avaliações pelo navegador (a API também espera 60 s por membro). */
const MIN_INTERVAL_MS = 5 * 60_000;

/**
 * Pede à API que avalie as conquistas do membro: ao entrar e quando a aba volta ao foco, no máximo a
 * cada 5 minutos. Falha de rede ou da API é silenciosa (as conquistas já ganhas continuam na conta).
 */
export function useAchievementSync(user: User | null) {
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    let last = 0;

    const run = () => {
      const now = Date.now();
      if (now - last < MIN_INTERVAL_MS) return;
      last = now;
      void syncAchievements()
        .then((result) => {
          if (!cancelled && result && result.newlyUnlocked.length > 0) playSound('powerup');
        })
        .catch(() => undefined);
    };

    run();
    const onVisible = () => {
      if (document.visibilityState === 'visible') run();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [user?.uid]);
}
