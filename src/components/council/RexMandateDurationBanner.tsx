import { useEffect, useState } from 'react';
import { Hourglass, Loader2 } from 'lucide-react';
import { listCountryMandates, acknowledgeMandateDuration } from '../../services/mandateService';
import { openRexElection } from '../../services/electionService';
import { useAlertModal } from '../AlertModalProvider';
import type { Mandate } from '../../types/mandate';

interface RexMandateDurationBannerProps {
  countryCode: string;
  currentUid: string;
  currentName: string;
}

const TERM_DAYS = 365;
const DAY_MS = 1000 * 60 * 60 * 24;

function toMillis(value: unknown): number | null {
  if (value && typeof value === 'object' && 'toMillis' in value) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return null;
}

/**
 * Sinaliza quando o mandato do Rex em exercício completa 1 ano (`CARTA_INSTITUCIONAL.md` Art. II,
 * "Duração do mandato" — reeleição obrigatória ao final). Decisão explícita do dono do produto: o
 * app não força nada sozinho, só avisa e dá um botão pro Conselho decidir — abrir nova eleição ou
 * manter o Rex atual (o que reinicia o aviso por mais 1 ano a partir de agora).
 */
export default function RexMandateDurationBanner({ countryCode, currentUid, currentName }: RexMandateDurationBannerProps) {
  const { showAlert, showConfirm } = useAlertModal();
  const [openRexMandate, setOpenRexMandate] = useState<Mandate | null>(null);
  const [daysServed, setDaysServed] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listCountryMandates(countryCode)
      .then((mandates) => {
        if (cancelled) return;
        const current = mandates.find((m) => m.role === 'rex' && !m.endedAt) ?? null;
        setOpenRexMandate(current);

        const startedMs = current ? toMillis(current.startedAt) : null;
        if (!current || startedMs === null) {
          setDaysServed(null);
          return;
        }
        const referenceMs = toMillis(current.durationWarningAcknowledgedAt) ?? startedMs;
        setDaysServed(Math.floor((Date.now() - referenceMs) / DAY_MS));
      })
      .catch((error) => console.error('Erro ao carregar mandato do Rex:', error));
    return () => {
      cancelled = true;
    };
  }, [countryCode]);

  if (!openRexMandate || daysServed === null || daysServed < TERM_DAYS) return null;

  async function handleOpenElection() {
    const confirmed = await showConfirm('Abrir nova eleição de Rex agora?', { confirmLabel: 'Abrir eleição' });
    if (!confirmed) return;
    setBusy(true);
    try {
      await openRexElection({ countryCode, openedByUid: currentUid, openedByName: currentName });
      showAlert('Eleição de Rex aberta.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível abrir a eleição.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function handleKeepRex() {
    if (!openRexMandate) return;
    setBusy(true);
    try {
      await acknowledgeMandateDuration(openRexMandate.id);
      showAlert('Mandato mantido — o aviso volta a aparecer daqui a 1 ano.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível registrar.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-amber-500/[0.06] border border-amber-500/20 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center gap-4">
      <Hourglass className="w-6 h-6 text-amber-400 shrink-0" />
      <div className="flex-1">
        <p className="text-sm font-bold text-white">O mandato do Rex atual já completou {daysServed} dias.</p>
        <p className="text-xs text-slate-400 mt-1">
          A Carta prevê reeleição ao final de 1 ano (Art. II) — o Conselho decide: abrir uma nova
          eleição agora ou manter o Rex atual.
        </p>
      </div>
      <div className="flex gap-2 shrink-0">
        <button
          type="button"
          disabled={busy}
          onClick={handleOpenElection}
          className="bg-amber-600 hover:bg-amber-500 disabled:opacity-50 px-4 h-10 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors"
        >
          Iniciar nova eleição
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={handleKeepRex}
          className="bg-white/5 hover:bg-white/10 disabled:opacity-50 border border-white/10 px-4 h-10 rounded-lg font-bold uppercase tracking-widest text-slate-300 text-xs transition-colors"
        >
          Manter o Rex atual
        </button>
        {busy && <Loader2 className="w-4 h-4 animate-spin text-slate-500 self-center" />}
      </div>
    </div>
  );
}
