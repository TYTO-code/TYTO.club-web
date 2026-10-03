import { useEffect, useState } from 'react';
import { CalendarDays, Loader2, PartyPopper } from 'lucide-react';
import {
  createCommunityEvent,
  listGlobalEvents,
  listNationalEvents,
  listPolisEvents,
} from '../services/communityEventService';
import { EVENT_THEME_REGISTRY } from '../styles/events/registry';
import { useAlertModal } from './AlertModalProvider';
import type { CommunityEvent, CommunityEventScope } from '../types/communityEvent';

interface CommunityEventPanelProps {
  scope: CommunityEventScope;
  currentUid: string;
  currentName: string;
  /** Obrigatório quando `scope !== 'global'`. */
  countryCode?: string;
  /** Obrigatório quando `scope === 'polis'`. */
  polisId?: string;
  polisName?: string;
}

const SCOPE_LABEL: Record<CommunityEventScope, string> = {
  global: 'Evento Global',
  national: 'Evento Nacional',
  polis: 'Evento da Polis',
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Cadastro de eventos da comunidade (Torneio de Cibersegurança, Hackathon, e outros tipos
 * futuros — ver `src/styles/events/registry.ts`) — enquanto o evento está no ar, o site ganha um
 * tema visual complementar automaticamente (`SeasonEventOverlay.tsx`). Um componente só, reusado
 * nos 3 escopos (Polis pelo Tribuno, Nacional pelo Conselheiro, Global por qualquer Rex — decisão
 * explícita do dono do produto) — a única coisa que muda é qual `list*`/filtro usar.
 */
export default function CommunityEventPanel({ scope, currentUid, currentName, countryCode, polisId, polisName }: CommunityEventPanelProps) {
  const { showAlert } = useAlertModal();
  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const [type, setType] = useState(EVENT_THEME_REGISTRY[0]?.key ?? '');
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    const load =
      scope === 'polis' && polisId
        ? listPolisEvents(polisId)
        : scope === 'national' && countryCode
          ? listNationalEvents(countryCode)
          : scope === 'global'
            ? listGlobalEvents()
            : Promise.resolve([]);

    load
      .then((result) => {
        if (!cancelled) setEvents(result);
      })
      .catch((error) => console.error('Erro ao carregar eventos:', error))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [scope, countryCode, polisId]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!type) {
      showAlert('Nenhum tipo de evento registrado ainda - peça pra alguém adicionar um em `src/styles/events/registry.ts`.', { type: 'warning' });
      return;
    }
    setBusy(true);
    try {
      const id = await createCommunityEvent({
        type,
        name,
        scope,
        countryCode,
        polisId,
        polisName,
        startDate,
        endDate,
        createdByUid: currentUid,
        createdByName: currentName,
      });
      setEvents((prev) => [
        { id, type, name: name.trim(), scope, countryCode, polisId, polisName, startDate, endDate, createdByUid: currentUid, createdByName: currentName },
        ...prev,
      ]);
      setName('');
      setStartDate('');
      setEndDate('');
      showAlert('Evento registrado - o tema visual entra no ar sozinho durante o período.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível registrar o evento.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  const today = todayIso();

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <PartyPopper className="w-4 h-4 text-cyan-400" />
        {SCOPE_LABEL[scope]}
      </h4>
      <p className="text-xs text-slate-500 mb-4">
        Enquanto durar, o site ganha um tema visual complementar ligado ao tipo do evento - só isso, não muda nenhuma regra institucional.
      </p>

      {EVENT_THEME_REGISTRY.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono">Nenhum tipo de evento registrado ainda.</p>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-2 mb-5">
          <select value={type} onChange={(e) => setType(e.target.value)} disabled={busy} className="bg-black/50 border border-white/10 rounded-lg text-sm text-slate-200 h-10 px-3 outline-none cursor-pointer disabled:opacity-50">
            {EVENT_THEME_REGISTRY.map((def) => (
              <option key={def.key} value={def.key}>{def.label}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Nome do evento"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={busy}
            className="bg-black/50 border border-white/10 rounded-lg text-sm text-white h-10 px-3 outline-none disabled:opacity-50"
          />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[9px] font-mono uppercase text-slate-500 block mb-1">Início</label>
              <input
                type="date"
                value={startDate}
                min={today}
                onChange={(e) => setStartDate(e.target.value)}
                disabled={busy}
                className="w-full bg-black/50 border border-white/10 rounded-lg text-sm text-slate-200 h-10 px-3 outline-none disabled:opacity-50"
              />
            </div>
            <div>
              <label className="text-[9px] font-mono uppercase text-slate-500 block mb-1">Fim</label>
              <input
                type="date"
                value={endDate}
                min={startDate || today}
                onChange={(e) => setEndDate(e.target.value)}
                disabled={busy}
                className="w-full bg-black/50 border border-white/10 rounded-lg text-sm text-slate-200 h-10 px-3 outline-none disabled:opacity-50"
              />
            </div>
          </div>
          <button type="submit" disabled={busy || !name.trim() || !startDate || !endDate} className="self-start bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 px-5 h-10 rounded-lg font-bold uppercase tracking-widest text-white text-xs flex items-center gap-2">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Registrar evento'}
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-slate-500 font-mono">Carregando...</p>
      ) : events.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono">Nenhum evento registrado ainda.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {events.map((event) => {
            const themeDef = EVENT_THEME_REGISTRY.find((def) => def.key === event.type);
            const isActive = event.startDate <= today && event.endDate >= today;
            return (
              <div key={event.id} className="bg-black/20 border border-white/5 rounded-lg p-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-slate-200 flex items-center gap-2">
                    {event.name}
                    {isActive && <span className="text-[9px] font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">ativo agora</span>}
                  </p>
                  <p className="text-[10px] text-slate-500 flex items-center gap-1.5 mt-1">
                    <CalendarDays className="w-3 h-3" /> {event.startDate} → {event.endDate} · {themeDef?.label ?? event.type}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
