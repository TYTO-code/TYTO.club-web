import { useEffect, useState } from 'react';
import { Ban, Loader2 } from 'lucide-react';
import { castMemberRemovalVote, resolveMemberRemovalIfDue } from '../../services/memberRemovalService';
import { useOpenMemberRemovalRequests } from '../../hooks/useMemberRemovalRequests';
import { useAlertModal } from '../AlertModalProvider';
import type { MemberRemovalVote } from '../../types/memberRemovalRequest';
import PendingPurgeList from './PendingPurgeList';

const VOTE_LABEL: Record<MemberRemovalVote, string> = { remover: 'Remover', manter: 'Manter' };

function toMillis(value: unknown): number | null {
  if (value && typeof value === 'object' && 'toMillis' in value) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return null;
}

/**
 * Votação do Conselho sobre uma remoção de conta proposta pelo Rex (`MemberRemovalRequestPanel.tsx`)
 * — maioria do roster inteiro decide, mesmo padrão de resolução do impeachment de Conselheiro.
 */
export default function MemberRemovalVotingPanel({ currentUid }: { currentUid?: string }) {
  const { showAlert, showConfirm } = useAlertModal();
  const { requests, loading } = useOpenMemberRemovalRequests();
  const [votingId, setVotingId] = useState<string | null>(null);

  const myBallots = requests.filter((r) => currentUid && r.eligibleVoterUids.includes(currentUid) && !r.votes?.[currentUid]);

  useEffect(() => {
    requests.forEach((r) => {
      const closesAtMs = toMillis(r.closesAt);
      if (closesAtMs && Date.now() >= closesAtMs) {
        resolveMemberRemovalIfDue(r.id).catch((error) => console.error('Erro ao resolver remoção de conta vencida:', error));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requests.map((r) => `${r.id}:${Object.keys(r.votes ?? {}).length}`).join(',')]);

  async function handleVote(requestId: string, vote: MemberRemovalVote) {
    if (!currentUid) return;
    if (vote === 'remover') {
      const confirmed = await showConfirm('Votar pela remoção desta conta?', { confirmLabel: 'Remover', tone: 'danger' });
      if (!confirmed) return;
    }
    setVotingId(requestId);
    try {
      await castMemberRemovalVote(requestId, currentUid, vote);
      showAlert('Voto registrado.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível votar.', { type: 'error' });
    } finally {
      setVotingId(null);
    }
  }

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <Ban className="w-4 h-4 text-rose-400" />
        Remoção de Conta — proposta pelo Rex
      </h4>
      <p className="text-xs text-slate-500 mb-4">
        O Rex propõe; o Conselho decide por maioria do roster inteiro. Sem a decisão do Conselho,
        nada muda na conta do alvo.
      </p>

      {loading ? (
        <p className="text-sm text-slate-500 font-mono">Carregando...</p>
      ) : myBallots.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono">Nenhuma solicitação de remoção pendente do seu voto.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {myBallots.map((r) => (
            <div key={r.id} className="p-4 cmd-card">
              <p className="text-sm font-bold text-slate-200">Alvo: {r.targetName}</p>
              <p className="text-xs text-slate-500 italic mt-1 mb-3">"{r.reason}"</p>
              <div className="flex gap-2">
                {(['remover', 'manter'] as MemberRemovalVote[]).map((vote) => (
                  <button
                    key={vote}
                    type="button"
                    disabled={votingId === r.id}
                    onClick={() => handleVote(r.id, vote)}
                    className={`flex-1 py-2 rounded-lg font-bold uppercase tracking-widest text-[10px] transition-colors ${
                      vote === 'remover'
                        ? 'bg-rose-600 hover:bg-rose-500 text-white'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    } disabled:opacity-50`}
                  >
                    {votingId === r.id ? <Loader2 className="w-3 h-3 animate-spin mx-auto" /> : VOTE_LABEL[vote]}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <PendingPurgeList />
    </div>
  );
}
