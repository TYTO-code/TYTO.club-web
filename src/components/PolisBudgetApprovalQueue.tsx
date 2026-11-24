import { formatDracmas } from '../utils/dracmas';
import { useEffect, useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { usePendingPolisBudgetRequests } from '../hooks/usePolisBudgetRequests';
import {
  approvePolisBudgetRequest,
  resolvePolisBudgetRequestIfDue,
  vetoPolisBudgetRequest,
} from '../services/polisPotService';
import { useAlertModal } from './AlertModalProvider';

interface PolisBudgetApprovalQueueProps {
  approverUid?: string;
}

function toMillis(value: unknown): number | null {
  if (value && typeof value === 'object' && 'toMillis' in value) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return null;
}

/**
 * Fila de aprovação, pelo Conselho Régio, das solicitações de aumento de
 * orçamento propostas por Tribunos (`docs/ADMINISTRACAO_POLIS.md` Art. 1º
 * §3º) — espelha `MintApprovalQueue.tsx`, mesma decisão em escala de Polis.
 */
export default function PolisBudgetApprovalQueue({ approverUid }: PolisBudgetApprovalQueueProps) {
  const { requests, loading } = usePendingPolisBudgetRequests();
  const { showAlert, showConfirm } = useAlertModal();
  const [decidingId, setDecidingId] = useState<string | null>(null);
  const [vetoingId, setVetoingId] = useState<string | null>(null);
  const [vetoReason, setVetoReason] = useState('');

  // Auto-aprovação por silêncio (Art. 1º nota¹) — dispara ao carregar a fila.
  useEffect(() => {
    if (!approverUid) return;
    requests.forEach((request) => {
      const closesAtMs = toMillis(request.closesAt);
      if (closesAtMs && Date.now() >= closesAtMs) {
        resolvePolisBudgetRequestIfDue(request.id, approverUid).catch((error) =>
          console.error('Erro ao resolver solicitação de orçamento vencida:', error)
        );
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [approverUid, requests.map((request) => request.id).join(',')]);

  const handleApprove = async (requestId: string) => {
    if (!approverUid) return;
    const confirmed = await showConfirm('Aprovar esta solicitação? A transferência do Pote Nacional fica registrada no Ledger imediatamente.', {
      confirmLabel: 'Aprovar Orçamento',
    });
    if (!confirmed) return;

    setDecidingId(requestId);
    try {
      await approvePolisBudgetRequest(requestId, approverUid);
      showAlert('Orçamento aprovado e transferido.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível aprovar.', { type: 'error' });
    } finally {
      setDecidingId(null);
    }
  };

  const handleVeto = async (requestId: string) => {
    if (!approverUid) return;
    if (!vetoReason.trim()) {
      showAlert('Um veto exige justificativa.', { type: 'warning' });
      return;
    }

    setDecidingId(requestId);
    try {
      await vetoPolisBudgetRequest(requestId, approverUid, vetoReason.trim());
      setVetoingId(null);
      setVetoReason('');
      showAlert('Solicitação vetada.', { type: 'info' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível vetar.', { type: 'error' });
    } finally {
      setDecidingId(null);
    }
  };

  return (
    <div className="p-5 rounded-xl bg-rose-500/[0.04] border border-rose-500/20">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400" />
          Orçamento de Polis - Aprovação
        </h3>
        <span className="text-[10px] font-mono uppercase tracking-widest text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-md">
          {requests.length} pendente(s)
        </span>
      </div>
      <p className="text-xs text-slate-500 mb-4">
        Sem decisão em até 7 dias, a solicitação é aprovada automaticamente (Art. 1º nota¹).
      </p>

      {loading ? (
        <p className="text-sm text-slate-500 font-mono text-center py-6">Carregando...</p>
      ) : requests.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono text-center py-6">Nenhuma solicitação pendente.</p>
      ) : (
        <div className="space-y-3">
          {requests.map((request) => (
            <div key={request.id} className="p-4 cmd-card">
              <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                <div>
                  <p className="text-sm font-bold text-white">{request.polisName}</p>
                  <p className="text-xs text-slate-400">Proponente: {request.proposedByName}</p>
                </div>
                <p className="font-dracma font-black text-emerald-400 shrink-0">{formatDracmas(request.amount)}</p>
              </div>

              <p className="text-xs text-slate-300 italic mb-3">"{request.justification}"</p>

              {vetoingId === request.id ? (
                <div className="space-y-2">
                  <textarea
                    value={vetoReason}
                    onChange={(event) => setVetoReason(event.target.value)}
                    placeholder="Motivo do veto..."
                    rows={2}
                    className="w-full bg-black/50 border border-white/10 focus:border-rose-500/50 rounded-lg text-sm text-white p-2 outline-none transition-all"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={decidingId === request.id}
                      onClick={() => handleVeto(request.id)}
                      className="flex-1 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center justify-center gap-2"
                    >
                      {decidingId === request.id ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirmar veto'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setVetoingId(null);
                        setVetoReason('');
                      }}
                      className="px-4 py-2 rounded-lg font-bold uppercase tracking-widest text-slate-400 hover:text-white text-xs transition-colors"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={decidingId === request.id}
                    onClick={() => handleApprove(request.id)}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center justify-center gap-2"
                  >
                    {decidingId === request.id ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Aprovar'}
                  </button>
                  <button
                    type="button"
                    disabled={decidingId === request.id}
                    onClick={() => setVetoingId(request.id)}
                    className="flex-1 bg-black/40 hover:bg-black/60 border border-white/10 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-slate-300 text-xs transition-colors"
                  >
                    Vetar
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
