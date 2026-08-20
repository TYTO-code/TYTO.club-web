import { useEffect, useState } from 'react';
import { Loader2, Scroll } from 'lucide-react';
import { usePendingPolisCouncilRequests } from '../hooks/usePolisCouncilRequests';
import { decidePolisCouncilRequest, resolvePolisCouncilRequestIfDue } from '../services/polisCouncilRequestService';
import { POLIS_COUNCIL_REQUEST_KIND_LABEL } from '../types/polisCouncilRequest';
import { useAlertModal } from './AlertModalProvider';

interface PolisCouncilRequestApprovalQueueProps {
  decidedByUid?: string;
}

function toMillis(value: unknown): number | null {
  if (value && typeof value === 'object' && 'toMillis' in value) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return null;
}

/** Fila de decisão do Conselho pras três instâncias do Art. 5º além do orçamento. */
export default function PolisCouncilRequestApprovalQueue({ decidedByUid }: PolisCouncilRequestApprovalQueueProps) {
  const { requests, loading } = usePendingPolisCouncilRequests();
  const { showAlert } = useAlertModal();
  const [decidingId, setDecidingId] = useState<string | null>(null);
  const [noteById, setNoteById] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!decidedByUid) return;
    requests.forEach((request) => {
      const closesAtMs = toMillis(request.closesAt);
      if (closesAtMs && Date.now() >= closesAtMs) {
        resolvePolisCouncilRequestIfDue(request.id, decidedByUid).catch((error) =>
          console.error('Erro ao resolver solicitação ao Conselho vencida:', error)
        );
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [decidedByUid, requests.map((request) => request.id).join(',')]);

  async function handleDecide(requestId: string, decision: 'approved' | 'denied') {
    if (!decidedByUid) return;
    setDecidingId(requestId);
    try {
      await decidePolisCouncilRequest(requestId, decidedByUid, decision, noteById[requestId] ?? '');
      showAlert(decision === 'approved' ? 'Solicitação aprovada.' : 'Solicitação negada.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível decidir.', { type: 'error' });
    } finally {
      setDecidingId(null);
    }
  }

  return (
    <div className="p-5 rounded-xl bg-cyan-500/[0.04] border border-cyan-500/20">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Scroll className="w-4 h-4 text-cyan-400" />
          Solicitações de Polis ao Conselho
        </h3>
        <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-md">
          {requests.length} pendente(s)
        </span>
      </div>
      <p className="text-xs text-slate-500 mb-4">
        Estrutura administrativa: sem decisão em 7 dias, aprova automaticamente. As outras duas
        naturezas ficam pendentes indefinidamente sem decisão ativa (Art. 5º).
      </p>

      {loading ? (
        <p className="text-sm text-slate-500 font-mono text-center py-6">Carregando...</p>
      ) : requests.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono text-center py-6">Nenhuma solicitação pendente.</p>
      ) : (
        <div className="space-y-3">
          {requests.map((request) => (
            <div key={request.id} className="p-4 bg-black/30 border border-white/5 rounded-lg">
              <p className="text-[10px] uppercase tracking-widest text-slate-500">{POLIS_COUNCIL_REQUEST_KIND_LABEL[request.kind]}</p>
              <p className="text-sm font-bold text-white mb-1">{request.polisName}</p>
              <p className="text-xs text-slate-400 mb-2">Proponente: {request.proposedByName}</p>
              <p className="text-xs text-slate-300 italic mb-3">"{request.description}"</p>

              <input
                type="text"
                value={noteById[request.id] ?? ''}
                onChange={(event) => setNoteById((prev) => ({ ...prev, [request.id]: event.target.value }))}
                placeholder="Nota da decisão (opcional)"
                className="w-full mb-3 bg-black/50 border border-white/10 focus:border-cyan-500/50 rounded-lg text-sm text-white h-9 px-3 outline-none transition-all"
              />

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={decidingId === request.id}
                  onClick={() => handleDecide(request.id, 'approved')}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center justify-center gap-2"
                >
                  {decidingId === request.id ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Aprovar'}
                </button>
                <button
                  type="button"
                  disabled={decidingId === request.id}
                  onClick={() => handleDecide(request.id, 'denied')}
                  className="flex-1 bg-black/40 hover:bg-black/60 border border-white/10 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-slate-300 text-xs transition-colors"
                >
                  Negar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
