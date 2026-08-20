import { useState } from 'react';
import { Loader2, Scale } from 'lucide-react';
import { usePendingMediationContests } from '../hooks/usePolisMediations';
import { decidePolisMediationContest } from '../services/polisMediationService';
import { useAlertModal } from './AlertModalProvider';

interface PolisMediationContestQueueProps {
  decidedByUid?: string;
}

/**
 * Fila de decisão do Conselho sobre mediações contestadas
 * (`docs/ADMINISTRACAO_POLIS.md` Art. 4º §4º-§5º) — manter a mediação ou
 * revertê-la. Reversão repetida do mesmo Tribuno é sinalizada automaticamente
 * pro Conselho auditar (`polisMediationService.ts`).
 */
export default function PolisMediationContestQueue({ decidedByUid }: PolisMediationContestQueueProps) {
  const { mediations, loading } = usePendingMediationContests();
  const { showAlert } = useAlertModal();
  const [decidingId, setDecidingId] = useState<string | null>(null);
  const [noteById, setNoteById] = useState<Record<string, string>>({});

  async function handleDecide(mediationId: string, decision: 'upheld' | 'overturned') {
    if (!decidedByUid) return;
    setDecidingId(mediationId);
    try {
      await decidePolisMediationContest(mediationId, decidedByUid, decision, noteById[mediationId] ?? '');
      showAlert(decision === 'upheld' ? 'Mediação mantida.' : 'Mediação revertida.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível decidir.', { type: 'error' });
    } finally {
      setDecidingId(null);
    }
  }

  return (
    <div className="p-5 rounded-xl bg-amber-500/[0.04] border border-amber-500/20">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Scale className="w-4 h-4 text-amber-400" />
          Contestações de Mediação
        </h3>
        <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md">
          {mediations.length} pendente(s)
        </span>
      </div>
      <p className="text-xs text-slate-500 mb-4">Reversão repetida do mesmo Tribuno é sinalizada pra auditoria (Art. 4º §5º).</p>

      {loading ? (
        <p className="text-sm text-slate-500 font-mono text-center py-6">Carregando...</p>
      ) : mediations.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono text-center py-6">Nenhuma contestação pendente.</p>
      ) : (
        <div className="space-y-3">
          {mediations.map((mediation) => (
            <div key={mediation.id} className="p-4 bg-black/30 border border-white/5 rounded-lg">
              <p className="text-sm font-bold text-white">{mediation.polisName} — Tribuno {mediation.tribunoName}</p>
              <p className="text-xs text-slate-400 mb-2">Partes: {mediation.partiesNames.join(', ')}</p>
              <p className="text-xs text-slate-300 mb-1">Resumo: {mediation.summary}</p>
              <p className="text-xs text-slate-300 mb-2">Resolução original: {mediation.resolution}</p>
              <p className="text-xs text-amber-300 italic mb-3">
                Contestado por {mediation.contestedByName}: "{mediation.contestReason}"
              </p>

              <input
                type="text"
                value={noteById[mediation.id] ?? ''}
                onChange={(event) => setNoteById((prev) => ({ ...prev, [mediation.id]: event.target.value }))}
                placeholder="Nota da decisão (opcional)"
                className="w-full mb-3 bg-black/50 border border-white/10 focus:border-amber-500/50 rounded-lg text-sm text-white h-9 px-3 outline-none transition-all"
              />

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={decidingId === mediation.id}
                  onClick={() => handleDecide(mediation.id, 'upheld')}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center justify-center gap-2"
                >
                  {decidingId === mediation.id ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Manter'}
                </button>
                <button
                  type="button"
                  disabled={decidingId === mediation.id}
                  onClick={() => handleDecide(mediation.id, 'overturned')}
                  className="flex-1 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors"
                >
                  Reverter
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
