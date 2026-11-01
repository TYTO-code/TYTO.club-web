import { useEffect, useMemo, useState } from 'react';
import { Loader2, UserCog } from 'lucide-react';
import { useCountryProjects } from '../../hooks/useCountryProjects';
import { useOpenProjectLeaderChanges } from '../../hooks/useProjectLeaderChanges';
import { proposeLeaderChange, resolveLeaderChangeIfDue, voteLeaderChange } from '../../services/projectLeaderChangeService';
import { getPublicUsers, type PublicUser } from '../../services/userService';
import type { FormerLeaderFate } from '../../types/projectLeaderChange';
import { FORMER_LEADER_FATE_LABELS, leaderChangeSummary } from '../../utils/projectLeaderChange';
import { useAlertModal } from '../AlertModalProvider';
import MemberPicker from '../dracmas/MemberPicker';

function toMillis(value: unknown): number | null {
  if (value && typeof value === 'object' && 'toMillis' in value) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return null;
}

const ROLE_LABELS: Record<string, string> = { leader: 'líder', partner: 'sócio', contributor: 'contribuidor', seller: 'vendedor' };

interface ProjectLeaderChangePanelProps {
  countryCode: string;
  currentUid: string;
}

interface Draft {
  newLeaderUid: string;
  reason: string;
  fate: FormerLeaderFate;
}

const EMPTY_DRAFT: Draft = { newLeaderUid: '', reason: '', fate: 'contributor' };

/**
 * Substituição do líder técnico de Projeto pelo Conselho (`docs/ADMINISTRACAO_REINO.md` Art. 7º
 * §6º–§8º): um Conselheiro propõe com justificativa, o líder atual é avisado e o Conselho do reino
 * vota por maioria simples, sem quem participa do Projeto. O novo líder pode vir da equipe ou de
 * fora, mas precisa ser membro da TYTO. Tudo é validado e aplicado pela API; aqui só pedimos.
 */
export default function ProjectLeaderChangePanel({ countryCode, currentUid }: ProjectLeaderChangePanelProps) {
  const { showAlert } = useAlertModal();
  const { projects, loading: loadingProjects } = useCountryProjects(countryCode);
  const { changes, loading: loadingChanges } = useOpenProjectLeaderChanges(countryCode);
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [openFormId, setOpenFormId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [submitting, setSubmitting] = useState(false);
  const [votingId, setVotingId] = useState<string | null>(null);

  useEffect(() => {
    getPublicUsers()
      .then(setUsers)
      .catch((error) => console.error('Erro ao carregar membros para indicar líder:', error))
      .finally(() => setLoadingUsers(false));
  }, []);

  // Votações vencidas são apuradas pela API ao abrir o painel (status quo sem maioria).
  useEffect(() => {
    changes.forEach((change) => {
      const closesAtMs = toMillis(change.closesAt);
      if (closesAtMs && Date.now() >= closesAtMs) {
        resolveLeaderChangeIfDue(change.id).catch((error) => console.error('Erro ao apurar votação vencida:', error));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [changes.map((change) => change.id).join(',')]);

  const changeByProject = useMemo(() => new Map(changes.map((change) => [change.projectId, change])), [changes]);

  function candidatesFor(team: { uid: string }[]): PublicUser[] {
    // Equipe primeiro (troca interna é o caso comum), depois o resto da TYTO.
    const teamUids = new Set(team.map((member) => member.uid));
    return [...users].sort((a, b) => Number(teamUids.has(b.uid)) - Number(teamUids.has(a.uid)));
  }

  async function handlePropose(projectId: string) {
    if (!draft.newLeaderUid) {
      showAlert('Escolha quem assume a liderança.', { type: 'warning' });
      return;
    }
    if (draft.reason.trim().length < 10) {
      showAlert('Descreva a justificativa fundada no desempenho (Art. 7º §6º).', { type: 'warning' });
      return;
    }
    setSubmitting(true);
    try {
      const result = await proposeLeaderChange(projectId, {
        newLeaderUid: draft.newLeaderUid,
        reason: draft.reason.trim(),
        formerLeaderFate: draft.fate,
      });
      setOpenFormId(null);
      setDraft(EMPTY_DRAFT);
      showAlert(`Votação aberta para ${result.voters} Conselheiro(s). O líder atual foi avisado.`, { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível abrir a votação.', { type: 'error' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVote(changeId: string, vote: 'sim' | 'nao') {
    setVotingId(changeId);
    try {
      const outcome = await voteLeaderChange(changeId, vote);
      if (!outcome.resolved) {
        showAlert('Voto registrado. Aguardando os demais.', { type: 'success' });
      } else if (outcome.status === 'approved') {
        showAlert('Maioria alcançada. A liderança do Projeto foi substituída.', { type: 'success' });
      } else if (outcome.status === 'rejected') {
        showAlert('A substituição não reuniu maioria e foi rejeitada.', { type: 'info' });
      } else {
        showAlert('A votação foi encerrada sem efeito: as condições mudaram durante a votação.', { type: 'info' });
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
        <UserCog className="w-4 h-4 text-amber-400" />
        Substituição de Líder Técnico (Art. 7º §6º)
      </h4>
      <p className="text-xs text-slate-500 mb-4">
        Um Conselheiro propõe com justificativa, o líder atual é avisado e o Conselho do reino decide por
        maioria simples em até 7 dias. Quem participa do Projeto não propõe nem vota. O novo líder pode
        ser da equipe ou de fora, desde que seja membro da TYTO.
      </p>

      {loadingProjects || loadingChanges ? (
        <p className="text-sm text-slate-500 font-mono">Carregando...</p>
      ) : (
        <div className="flex flex-col gap-3">
          {changes.length > 0 && (
            <div className="flex flex-col gap-3">
              <p className="text-[10px] uppercase font-bold tracking-widest text-amber-400">Votações abertas</p>
              {changes.map((change) => {
                const summary = leaderChangeSummary(change, currentUid);
                const formerNames = Object.values(change.previousLeaderNames ?? {}).join(', ') || 'sem líder';
                return (
                  <div key={change.id} className="p-4 cmd-card flex flex-col gap-2">
                    <p className="text-sm font-bold text-white">{change.projectTitle}</p>
                    <p className="text-xs text-slate-300">
                      {formerNames} → <span className="text-amber-300 font-bold">{change.newLeaderName}</span>
                      {change.newLeaderPreviousRole ? ` (hoje ${ROLE_LABELS[change.newLeaderPreviousRole] ?? change.newLeaderPreviousRole})` : ' (de fora do Projeto)'}
                    </p>
                    <p className="text-[11px] text-slate-500">Ex-líder: {FORMER_LEADER_FATE_LABELS[change.formerLeaderFate] ?? change.formerLeaderFate}</p>
                    <p className="text-xs text-slate-400">{change.reason}</p>
                    <p className="text-[10px] text-slate-500 font-mono">Proposta de {change.proposedByName}</p>
                    <p className="text-[10px] uppercase font-bold text-amber-400">
                      Sim {summary.yes} · Não {summary.no} · maioria: {summary.majority} de {change.eligibleVoterUids.length}
                    </p>
                    {!summary.isEligible ? (
                      <p className="text-[11px] text-slate-500 font-mono">Você não integra o roster votante (participação no Projeto, indicado ou outro reino).</p>
                    ) : summary.alreadyVoted ? (
                      <p className="text-sm text-emerald-400 font-mono">Voto registrado. Aguardando os demais.</p>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={votingId === change.id}
                          onClick={() => handleVote(change.id, 'sim')}
                          className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase text-white"
                        >
                          Sim, substituir
                        </button>
                        <button
                          type="button"
                          disabled={votingId === change.id}
                          onClick={() => handleVote(change.id, 'nao')}
                          className="bg-black/40 border border-white/10 hover:border-rose-500/30 disabled:opacity-50 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase text-slate-300 hover:text-rose-300"
                        >
                          Não
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {projects.length === 0 ? (
            <p className="text-xs text-slate-500 font-mono">Nenhum Projeto com líder técnico neste reino.</p>
          ) : (
            projects.map((project) => {
              const openChange = changeByProject.get(project.id);
              const isMember = project.team.some((member) => member.uid === currentUid);
              const formOpen = openFormId === project.id;
              return (
                <div key={project.id} className="p-4 cmd-card">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-white">{project.title}</p>
                    <span className="text-[10px] text-slate-500 font-mono">Líder: {project.leaderName ?? project.leaderUid}</span>
                  </div>

                  {openChange ? (
                    <p className="text-[11px] text-amber-400 font-mono mt-2">Votação de substituição em andamento (acima).</p>
                  ) : isMember ? (
                    <p className="text-[11px] text-slate-500 font-mono mt-2">Você participa deste Projeto e está impedido de propor (Art. 7º §4º).</p>
                  ) : !formOpen ? (
                    <button
                      type="button"
                      onClick={() => {
                        setOpenFormId(project.id);
                        setDraft(EMPTY_DRAFT);
                      }}
                      className="mt-2 bg-black/40 border border-white/10 hover:border-amber-500/40 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest text-slate-300 hover:text-amber-300"
                    >
                      Propor substituição do líder
                    </button>
                  ) : (
                    <div className="flex flex-col gap-3 mt-3">
                      <MemberPicker
                        label="Novo líder (da equipe ou de fora)"
                        members={candidatesFor(project.team).filter((user) => user.uid !== project.leaderUid)}
                        selectedUid={draft.newLeaderUid}
                        onSelect={(uid) => setDraft((prev) => ({ ...prev, newLeaderUid: uid }))}
                        loading={loadingUsers}
                        disabled={submitting}
                      />
                      <label className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">O que acontece com o líder atual</span>
                        <select
                          value={draft.fate}
                          disabled={submitting}
                          onChange={(e) => setDraft((prev) => ({ ...prev, fate: e.target.value as FormerLeaderFate }))}
                          className="bg-black/50 border border-white/10 rounded-lg text-sm text-white px-3 py-2 outline-none"
                        >
                          {(Object.keys(FORMER_LEADER_FATE_LABELS) as FormerLeaderFate[]).map((fate) => (
                            <option key={fate} value={fate}>{FORMER_LEADER_FATE_LABELS[fate]}</option>
                          ))}
                        </select>
                      </label>
                      <textarea
                        placeholder="Justificativa fundada no desempenho (ex.: plano de recuperação não entregue ou sem efeito)"
                        value={draft.reason}
                        disabled={submitting}
                        onChange={(e) => setDraft((prev) => ({ ...prev, reason: e.target.value }))}
                        className="bg-black/50 border border-white/10 rounded-lg text-sm text-white px-3 py-2 outline-none resize-none h-20"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handlePropose(project.id)}
                          className="bg-amber-600 hover:bg-amber-500 disabled:opacity-50 px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest text-white flex items-center gap-2"
                        >
                          {submitting && <Loader2 className="w-3 h-3 animate-spin" />}
                          Abrir votação
                        </button>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => setOpenFormId(null)}
                          className="px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-white"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
