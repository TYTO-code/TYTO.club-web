import { useEffect, useState } from 'react';
import { Ban, Loader2 } from 'lucide-react';
import { useCountryProjects } from '../../hooks/useCountryProjects';
import { useOpenProjectClosureVotes } from '../../hooks/useProjectClosureVotes';
import { castProjectClosureVote, openProjectClosureVote, resolveProjectClosureVoteIfDue } from '../../services/projectClosureService';
import { useAlertModal } from '../AlertModalProvider';

function toMillis(value: unknown): number | null {
  if (value && typeof value === 'object' && 'toMillis' in value) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return null;
}

interface ProjectClosurePanelProps {
  countryCode: string;
  currentUid: string;
  currentName: string;
}

/**
 * Encerramento de Projeto por decisão do Conselho (`docs/EMPRESAS.md` Art. 11º §1º-b) — exige
 * unanimidade dos Conselheiros do reino sem participação pessoal no Projeto; um único "não" já
 * rejeita. Projetos listados são os cujo líder técnico pertence a este reino (território derivado,
 * mesmo princípio de `useCountryProjects.ts`).
 */
export default function ProjectClosurePanel({ countryCode, currentUid, currentName }: ProjectClosurePanelProps) {
  const { showAlert } = useAlertModal();
  const { projects, loading: loadingProjects } = useCountryProjects(countryCode);
  const { votes, loading: loadingVotes } = useOpenProjectClosureVotes();
  const countryVotes = votes.filter((vote) => vote.countryCode === countryCode);
  const voteByProjectId = new Map(countryVotes.map((vote) => [vote.projectId, vote]));

  const [openingReason, setOpeningReason] = useState<Record<string, string>>({});
  const [openingProjectId, setOpeningProjectId] = useState<string | null>(null);
  const [votingId, setVotingId] = useState<string | null>(null);

  useEffect(() => {
    countryVotes.forEach((vote) => {
      const closesAtMs = toMillis(vote.closesAt);
      if (closesAtMs && Date.now() >= closesAtMs) {
        resolveProjectClosureVoteIfDue(vote.id).catch((error) =>
          console.error('Erro ao resolver votação de encerramento vencida:', error)
        );
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countryVotes.map((vote) => `${vote.id}:${Object.keys(vote.votes ?? {}).length}`).join(',')]);

  async function handleOpen(project: { id: string; title: string; team: { uid: string; role: string }[] }) {
    const reason = openingReason[project.id]?.trim();
    if (!reason) {
      showAlert('Descreva a justificativa — desempenho insustentável ou violação da Carta (Art. 11º §1º-b).', { type: 'warning' });
      return;
    }
    setOpeningProjectId(project.id);
    try {
      const members = Object.fromEntries(project.team.map((m) => [m.uid, m.role]));
      await openProjectClosureVote({ id: project.id, title: project.title, members }, countryCode, reason, currentUid, currentName);
      setOpeningReason((prev) => ({ ...prev, [project.id]: '' }));
      showAlert('Votação de encerramento aberta — exige unanimidade.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível abrir a votação.', { type: 'error' });
    } finally {
      setOpeningProjectId(null);
    }
  }

  async function handleVote(voteId: string, vote: 'sim' | 'nao') {
    setVotingId(voteId);
    try {
      const outcome = await castProjectClosureVote(voteId, currentUid, vote);
      if (outcome.resolved) {
        showAlert(outcome.approved ? 'Unanimidade alcançada — Projeto encerrado.' : 'Encerramento rejeitado.', {
          type: outcome.approved ? 'success' : 'info',
        });
      } else {
        showAlert('Voto registrado — aguardando os demais.', { type: 'success' });
      }
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível votar.', { type: 'error' });
    } finally {
      setVotingId(null);
    }
  }

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <Ban className="w-4 h-4 text-red-400" />
        Encerramento de Projetos (Art. 11º §1º-b)
      </h4>
      <p className="text-xs text-slate-500 mb-4">
        Decisão do Conselho exige unanimidade dos Conselheiros sem participação pessoal no Projeto —
        um único "não" já rejeita. Projetos cujo líder técnico pertence a este reino.
      </p>

      {loadingProjects || loadingVotes ? (
        <p className="text-sm text-slate-500 font-mono">Carregando...</p>
      ) : projects.length === 0 ? (
        <p className="text-xs text-slate-500 font-mono">Nenhum Projeto com líder técnico neste reino.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {projects.map((project) => {
            const vote = voteByProjectId.get(project.id);
            const alreadyVoted = !!vote && !!vote.votes?.[currentUid];
            const isEligible = !!vote && vote.eligibleVoterUids.includes(currentUid);

            return (
              <div key={project.id} className="p-4 cmd-card">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="text-sm font-bold text-white">{project.title}</p>
                  <span className="text-[10px] text-slate-500 font-mono">Líder: {project.leaderName ?? project.leaderUid}</span>
                </div>

                {!vote ? (
                  <div className="flex flex-col gap-2">
                    <textarea
                      placeholder="Justificativa — desempenho insustentável ou violação da Carta"
                      value={openingReason[project.id] ?? ''}
                      onChange={(e) => setOpeningReason((prev) => ({ ...prev, [project.id]: e.target.value }))}
                      disabled={openingProjectId === project.id}
                      className="bg-black/50 border border-white/10 rounded-lg text-sm text-white px-3 py-2 outline-none resize-none h-16"
                    />
                    <button
                      type="button"
                      disabled={openingProjectId === project.id}
                      onClick={() => handleOpen(project)}
                      className="self-start bg-red-600 hover:bg-red-500 disabled:opacity-50 px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest text-white flex items-center gap-2"
                    >
                      {openingProjectId === project.id && <Loader2 className="w-3 h-3 animate-spin" />}
                      Propor encerramento
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <p className="text-xs text-slate-400">{vote.reason}</p>
                    <p className="text-[10px] uppercase font-bold text-amber-400">
                      {Object.keys(vote.votes ?? {}).length} / {vote.eligibleVoterUids.length} votaram
                    </p>
                    {!isEligible ? (
                      <p className="text-[11px] text-slate-500 font-mono">Você está impedido de votar (participação pessoal no Projeto) ou não é Conselheiro deste reino.</p>
                    ) : alreadyVoted ? (
                      <p className="text-sm text-emerald-400 font-mono">Voto registrado — aguardando os demais.</p>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={votingId === vote.id}
                          onClick={() => handleVote(vote.id, 'sim')}
                          className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase text-white"
                        >
                          Sim, encerrar
                        </button>
                        <button
                          type="button"
                          disabled={votingId === vote.id}
                          onClick={() => handleVote(vote.id, 'nao')}
                          className="bg-black/40 border border-white/10 hover:border-rose-500/30 disabled:opacity-50 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase text-slate-300 hover:text-rose-300"
                        >
                          Não
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
