import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, RadioTower } from 'lucide-react';
import { leadsService } from '../../services/leadsService';
import type { CollectorState } from '../../types/leads';
import { summarizeCollector, type CollectorTone } from '../../utils/collectorStatus';

const TONE: Record<CollectorTone, string> = {
  ok: 'border-emerald-500/30 bg-emerald-500/5 text-emerald-200',
  busy: 'border-sky-500/30 bg-sky-500/5 text-sky-200',
  warn: 'border-amber-500/30 bg-amber-500/5 text-amber-200',
  error: 'border-rose-500/30 bg-rose-500/5 text-rose-200',
};

const POLL_ACTIVE_MS = 8_000;
const POLL_IDLE_MS = 60_000;

/**
 * Faixa de estado do coletor para quem cuida da coleta (líder do projeto, Conselheiro, admin): vivo ou não, com ou
 * sem os arquivos da Receita, o que está rodando e o resultado da última coleta. Pergunta de novo sozinha enquanto
 * há coleta em curso. Tudo vem do servidor — se não souber, não diz.
 */
export default function CollectorBanner({ projectId }: { projectId: string }) {
  const [state, setState] = useState<{ projectId: string; data: CollectorState | null } | null>(null);
  const current = state?.projectId === projectId ? state.data : undefined;
  const summary = current ? summarizeCollector(current) : null;

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      let next: CollectorState | null = null;
      try {
        next = await leadsService.collector(projectId);
      } catch {
        next = null; // sem resposta: mostra "não foi possível" em vez de uma frase velha
      }
      if (cancelled) return;
      setState({ projectId, data: next });
      const busy = next ? summarizeCollector(next).active : false;
      timer = setTimeout(tick, busy ? POLL_ACTIVE_MS : POLL_IDLE_MS);
    };
    void tick();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [projectId]);

  if (state === null || state.projectId !== projectId) {
    return (
      <div role="status" className="cmd-card p-3 text-xs text-slate-500 flex items-center gap-2">
        <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" /> Verificando o coletor…
      </div>
    );
  }
  if (!summary) {
    return (
      <p role="status" className={`border px-4 py-3 text-xs ${TONE.warn}`}>
        Não foi possível consultar o coletor agora.
      </p>
    );
  }
  const Icon = summary.tone === 'ok' ? CheckCircle2 : summary.tone === 'busy' ? Loader2 : summary.tone === 'error' ? AlertTriangle : RadioTower;
  return (
    <div role="status" aria-live="polite" className={`border px-4 py-3 text-xs space-y-1 ${TONE[summary.tone]}`}>
      <p className="flex items-start gap-2 font-bold">
        <Icon className={`w-4 h-4 shrink-0 ${summary.tone === 'busy' ? 'animate-spin motion-reduce:animate-none' : ''}`} aria-hidden="true" />
        <span>{summary.headline}</span>
      </p>
      {summary.hint && <p className="pl-6 text-[11px] opacity-80">{summary.hint}</p>}
    </div>
  );
}
