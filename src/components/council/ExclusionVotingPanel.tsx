import { useEffect, useState } from 'react';
import { Scale, Loader2 } from 'lucide-react';
import { auth } from '../../services/firebase';
import { useOpenConselhoExclusionVotes } from '../../hooks/useConselhoExclusionVotes';
import { castExclusionVote, resolveConselhoExclusionVoteIfDue } from '../../services/conselhoExclusionService';
import { useCountryOptions } from '../../hooks/useCountryOptions';
import { useAlertModal } from '../AlertModalProvider';

function toMillis(value: unknown): number | null {
  if (value && typeof value === 'object' && 'toMillis' in value) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return null;
}

/**
 * Cédula secreta-na-interface da votação de exclusão (Art. IV) — cada
 * Conselheiro vota em qual colega deixa a cadeira, nunca em si mesmo.
 */
export default function ExclusionVotingPanel() {
  const COUNTRY_OPTIONS = useCountryOptions();
  const { showAlert } = useAlertModal();
  const { votes, loading } = useOpenConselhoExclusionVotes();
  const [castingVoteId, setCastingVoteId] = useState<string | null>(null);
  const uid = auth.currentUser?.uid;

  const myVotes = votes.filter((vote) => uid && vote.eligibleVoterUids.includes(uid));

  useEffect(() => {
    if (!uid) return;
    votes.forEach((vote) => {
      const closesAtMs = toMillis(vote.closesAt);
      if (closesAtMs && Date.now() >= closesAtMs) {
        resolveConselhoExclusionVoteIfDue(vote.id).catch((error) =>
          console.error('Erro ao resolver votação de exclusão vencida:', error)
        );
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, votes.map((vote) => `${vote.id}:${Object.keys(vote.votes ?? {}).length}`).join(',')]);

  if (loading || myVotes.length === 0) return null;

  return (
    <div className="bg-amber-500/[0.04] border border-amber-500/20 rounded-xl p-6">
      <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <Scale className="w-4 h-4 text-amber-400" />
        Votação de Exclusão (Art. IV)
      </h4>
      <p className="text-xs text-slate-500 mb-4">
        O reino encolheu e há Conselheiros em excesso - vote em qual colega deixa a cadeira. Cédula
        secreta-na-interface, nunca em si mesmo.
      </p>

      <div className="flex flex-col gap-4">
        {myVotes.map((vote) => {
          const alreadyVoted = !!uid && !!vote.votes?.[uid];
          const countryLabel = COUNTRY_OPTIONS.find((option) => option.code === vote.countryCode)?.label ?? vote.countryCode;
          const candidates = vote.eligibleVoterUids.filter((candidateUid) => candidateUid !== uid);

          return (
            <div key={vote.id} className="p-4 cmd-card">
              <p className="text-xs text-slate-500 mb-3">{countryLabel}</p>
              {alreadyVoted ? (
                <p className="text-sm text-emerald-400 font-mono">Voto registrado - aguardando os demais.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {candidates.map((candidateUid) => (
                    <button
                      key={candidateUid}
                      type="button"
                      disabled={castingVoteId === vote.id}
                      onClick={async () => {
                        if (!uid) return;
                        setCastingVoteId(vote.id);
                        try {
                          await castExclusionVote(vote.id, uid, candidateUid);
                          showAlert('Voto registrado.', { type: 'success' });
                        } catch (error) {
                          showAlert(error instanceof Error ? error.message : 'Não foi possível votar.', { type: 'error' });
                        } finally {
                          setCastingVoteId(null);
                        }
                      }}
                      className="bg-black/30 hover:bg-amber-500/10 border border-white/10 hover:border-amber-500/30 disabled:opacity-50 px-4 py-2 rounded-lg text-xs font-bold text-slate-200 hover:text-amber-300 transition-colors flex items-center gap-2"
                    >
                      {castingVoteId === vote.id ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                      {vote.eligibleVoterNames?.[candidateUid] ?? candidateUid}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
