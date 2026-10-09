import { useState } from 'react';
import { Gavel } from 'lucide-react';
import { auth } from '../../services/firebase';
import { useMyDisputes } from '../../hooks/useMyDisputes';
import { castDisputeVote } from '../../services/disputeService';
import { useAlertModal } from '../AlertModalProvider';

/** Contestações de missão pendentes de voto do Conselheiro ou do Tribuno (1ª instância; voto via API). */
export default function DisputeVotingQueue() {
  const { showAlert, showConfirm } = useAlertModal();
  const { disputes: pendingDisputes, loading: disputesLoading } = useMyDisputes(auth.currentUser?.uid);
  const [votingDisputeId, setVotingDisputeId] = useState<string | null>(null);

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
        <Gavel className="w-4 h-4 text-red-400" />
        Contestações Pendentes
      </h4>

      {disputesLoading ? (
        <p className="text-sm text-slate-500 font-mono text-center py-8">Carregando...</p>
      ) : pendingDisputes.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono text-center py-8">Nenhuma contestação pendente para você votar.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {pendingDisputes.map((dispute) => (
            <div key={dispute.id} className="p-4 cmd-card">
              <p className="text-sm font-bold text-white">{dispute.missionTitle}</p>
              <p className="text-xs text-slate-400 mt-1">
                Concluída por <span className="font-bold text-slate-200">{dispute.accusedName}</span>, contestada por{' '}
                <span className="font-bold text-slate-200">{dispute.raisedByName}</span>
              </p>
              {dispute.reason && (
                <p className="text-xs text-slate-500 italic mt-2">"{dispute.reason}"</p>
              )}
              <div className="flex gap-2 mt-4">
                <button
                  type="button"
                  disabled={votingDisputeId === dispute.id}
                  onClick={async () => {
                    const confirmed = await showConfirm(
                      'Confirma que a missão NÃO foi concluída de fato? Se a maioria concordar, o Dracmas e o XP da missão são estornados e ela reabre (a patente não muda).',
                      { confirmLabel: 'Concordo', tone: 'danger' }
                    );
                    if (!confirmed || !auth.currentUser) return;

                    setVotingDisputeId(dispute.id);
                    try {
                      await castDisputeVote(dispute.id, 'uphold');
                    } catch (error) {
                      console.error('Erro ao votar na disputa:', error);
                      showAlert(error instanceof Error ? error.message : 'Não foi possível registrar seu voto.', { type: 'error' });
                    } finally {
                      setVotingDisputeId(null);
                    }
                  }}
                  className="flex-1 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors"
                >
                  Concordo (reverter)
                </button>
                <button
                  type="button"
                  disabled={votingDisputeId === dispute.id}
                  onClick={async () => {
                    if (!auth.currentUser) return;
                    setVotingDisputeId(dispute.id);
                    try {
                      await castDisputeVote(dispute.id, 'dismiss');
                    } catch (error) {
                      console.error('Erro ao votar na disputa:', error);
                      showAlert(error instanceof Error ? error.message : 'Não foi possível registrar seu voto.', { type: 'error' });
                    } finally {
                      setVotingDisputeId(null);
                    }
                  }}
                  className="flex-1 bg-white/5 hover:bg-white/10 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-slate-200 text-xs transition-colors border border-white/10"
                >
                  Discordo (manter)
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
