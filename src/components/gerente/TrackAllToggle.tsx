import { useState } from 'react';
import type { TranslationType } from '../../config/locales';
import { setTrackAllTasks } from '../../services/gerenteService';
import type { GerenteProjectCard } from '../../types/gerente';

type G = TranslationType['gerente'];

/*
 * Modo de acompanhamento das tasks do projeto. Em pasta, space ou workspace a API só conta as tasks
 * de missão (economia); o admin pode ligar "todas as tasks". Lista já acompanha tudo, sem botão.
 * Quem pode e o que muda é decisão da API (`podeAcompanharTudo`).
 */
export default function TrackAllToggle({ card, g, onChanged }: { card: GerenteProjectCard; g: G; onChanged: () => Promise<void> }) {
  const tracking = card.acompanhamento;
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  if (!tracking) return null;

  const run = async (ativo: boolean) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const n = await setTrackAllTasks(card.projectId, ativo);
      await onChanged();
      setAsking(false);
      if (ativo && n !== null) setMessage(g.trackAllDone.replace('{n}', String(n)));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const bigScope = tracking.escopo !== 'list';
  return (
    <div className="space-y-1">
      <p className="text-[11px] text-slate-400">{tracking.tudo ? g.trackAll : g.trackOnlyMissions}</p>
      {bigScope && card.podeAcompanharTudo && (
        <div className="space-y-2">
          {asking ? (
            <>
              <p className="text-[11px] text-amber-300">{g.trackAllWarn}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void run(true)}
                  className="border border-violet-500/50 bg-violet-500/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-violet-100 hover:bg-violet-500/20 disabled:opacity-50"
                >
                  {g.trackAllOn}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setAsking(false)}
                  className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-white disabled:opacity-50"
                >
                  {g.cancel}
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => (tracking.tudo ? void run(false) : setAsking(true))}
              className="text-[10px] font-black uppercase tracking-widest text-violet-300 hover:text-violet-200 disabled:opacity-50"
            >
              {tracking.tudo ? g.trackAllOff : g.trackAllOn}
            </button>
          )}
        </div>
      )}
      {message && <p role="status" className="text-xs text-emerald-300">{message}</p>}
      {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
    </div>
  );
}
