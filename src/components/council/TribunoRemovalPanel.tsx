import { useEffect, useMemo, useState } from 'react';
import { Gavel, Loader2 } from 'lucide-react';
import { useOpenTribunoRemovals } from '../../hooks/useTribunoRemovals';
import { proposeTribunoRemoval, resolveTribunoRemovalIfDue, voteTribunoRemoval } from '../../services/tribunoRemovalService';
import { getPublicUsers } from '../../services/userService';
import type { Polis } from '../../types/polis';
import type { TribunoRemovalBallot } from '../../types/tribunoRemoval';
import { isValidRemovalReason, TRIBUNO_REMOVAL_GROUND_LABELS, tribunoRemovalSummary } from '../../utils/tribunoRemoval';
import { useAlertModal } from '../AlertModalProvider';

function toMillis(value: unknown): number | null {
  if (value && typeof value === 'object' && 'toMillis' in value) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return null;
}

interface TribunoRemovalPanelProps {
  countryCode: string;
  /** Reino do Conselheiro: as votações em que ele decide (inclusive de Colônias) aparecem sempre. */
  ownCountryCode?: string | null;
  currentUid: string;
  polisList: Polis[];
}

interface Draft {
  reason: string;
}

const EMPTY_DRAFT: Draft = { reason: '' };
const MINUTE = 60_000;

const BALLOT_BUTTONS: Array<{ ballot: TribunoRemovalBallot; label: string; className: string }> = [
  { ballot: 'remover', label: 'Remover', className: 'bg-rose-600 hover:bg-rose-500 text-white' },
  { ballot: 'manter', label: 'Manter', className: 'bg-emerald-600 hover:bg-emerald-500 text-white' },
  { ballot: 'abster', label: 'Abster-se', className: 'bg-black/40 border border-white/10 hover:border-white/30 text-slate-300' },
];

/**
 * Destituição (ou não-renovação) do Tribuno pelo Conselho do reino (`docs/TRIBUNO.md`, "Processo de
 * destituição"): qualquer Conselheiro propõe com justificativa, o Tribuno é avisado, o Conselho vota
 * em cédula secreta por até 7 dias e mais de 50% decide; empate mantém. Tira só o cargo, nunca o
 * membro. Tudo é validado e aplicado pela API; aqui só pedimos e mostramos.
 */
export default function TribunoRemovalPanel({ countryCode, ownCountryCode, currentUid, polisList }: TribunoRemovalPanelProps) {
  const { showAlert, showConfirm } = useAlertModal();
  const territory = useOpenTribunoRemovals({ countryCode });
  const mine = useOpenTribunoRemovals({ realm: ownCountryCode ?? null });
  const loading = territory.loading || mine.loading;
  const removals = useMemo(() => {
    const byId = new Map([...territory.removals, ...mine.removals].map((removal) => [removal.id, removal]));
    return [...byId.values()];
  }, [territory.removals, mine.removals]);
  // Relógio de minuto: votação que vence com o painel aberto é apurada e some sem recarregar.
  const [minute, setMinute] = useState(() => Math.floor(Date.now() / MINUTE));
  useEffect(() => {
    const interval = setInterval(() => setMinute(Math.floor(Date.now() / MINUTE)), MINUTE);
    return () => clearInterval(interval);
  }, []);
  const [names, setNames] = useState<Record<string, string>>({});
  const [openFormId, setOpenFormId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [submitting, setSubmitting] = useState(false);
  const [votingId, setVotingId] = useState<string | null>(null);

  useEffect(() => {
    getPublicUsers()
      .then((users) => setNames(Object.fromEntries(users.map((user) => [user.uid, user.name]))))
      .catch((error) => console.error('Erro ao carregar nomes dos Tribunos:', error));
  }, []);

  // Votações vencidas: a API apura sozinha a cada 15 min; o painel adianta ao abrir e a cada minuto.
  useEffect(() => {
    removals.forEach((removal) => {
      const closesAtMs = toMillis(removal.closesAt);
      if (closesAtMs && minute * MINUTE >= closesAtMs) {
        resolveTribunoRemovalIfDue(removal.id).catch((error) => console.error('Erro ao apurar votação vencida:', error));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [removals.map((removal) => removal.id).join(','), minute]);

  const withTribuno = useMemo(
    () =>
      polisList
        .filter((polis) => polis.countryCode === countryCode && polis.tribunoUid)
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    [polisList, countryCode]
  );
  const openByPolis = useMemo(() => new Map(removals.map((removal) => [removal.polisId, removal])), [removals]);

  async function handlePropose(polis: Polis) {
    if (!isValidRemovalReason(draft.reason)) {
      showAlert('Escreva a justificativa (de 10 a 2000 caracteres). Ela vai para todos os Conselheiros e para o Tribuno.', { type: 'warning' });
      return;
    }
    setSubmitting(true);
    try {
      const result = await proposeTribunoRemoval({ polisId: polis.id, reason: draft.reason.trim(), ground: 'destituicao' });
      setOpenFormId(null);
      setDraft(EMPTY_DRAFT);
      showAlert(`Votação aberta para ${result.voters} Conselheiro(s). O Tribuno foi avisado.`, { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível abrir a votação.', { type: 'error' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVote(removalId: string, tribunoName: string, ballot: TribunoRemovalBallot) {
    const label = ballot === 'remover' ? 'remover' : ballot === 'manter' ? 'manter' : 'abster-se sobre';
    const confirmed = await showConfirm(`Confirmar voto para ${label} ${tribunoName}? A cédula é secreta e não pode ser trocada.`, {
      title: 'Confirmar voto',
      confirmLabel: 'Votar',
      tone: ballot === 'remover' ? 'danger' : 'default',
    });
    if (!confirmed) return;
    setVotingId(removalId);
    try {
      const outcome = await voteTribunoRemoval(removalId, ballot);
      if (!outcome.resolved) {
        showAlert('Voto registrado. Aguardando os demais.', { type: 'success' });
      } else if (outcome.status === 'removed') {
        showAlert('Maioria alcançada: o Tribuno foi destituído. A Pólis já pode abrir nova eleição.', { type: 'success' });
      } else if (outcome.status === 'kept') {
        showAlert('Maioria alcançada: o Tribuno foi mantido no cargo.', { type: 'info' });
      } else {
        showAlert('A votação foi encerrada sem efeito: o cargo mudou durante a votação.', { type: 'info' });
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
        <Gavel className="w-4 h-4 text-rose-400" />
        Destituição de Tribuno
      </h4>
      <p className="text-xs text-slate-500 mb-4">
        Qualquer Conselheiro do reino propõe, com justificativa. O Tribuno é avisado e o Conselho vota em cédula
        secreta (remover, manter ou abster) por até 7 dias. Mais da metade num lado decide na hora; no prazo, ou quando
        todos votarem, vence o lado com mais votos e empate mantém o Tribuno. Só o resultado é publicado, nunca a contagem. Sai só o cargo: o membro continua na TYTO, com patente e
        Dracmas.
      </p>

      {loading ? (
        <p className="text-sm text-slate-500 font-mono">Carregando...</p>
      ) : (
        <div className="flex flex-col gap-3">
          {removals.length > 0 && (
            <div className="flex flex-col gap-3">
              <p className="text-[10px] uppercase font-bold tracking-widest text-rose-400">Votações abertas</p>
              {removals.map((removal) => {
                const summary = tribunoRemovalSummary(removal, currentUid);
                const closesAtMs = toMillis(removal.closesAt);
                const expired = closesAtMs !== null && minute * MINUTE >= closesAtMs;
                return (
                  <div key={removal.id} className="p-4 cmd-card flex flex-col gap-2">
                    <p className="text-sm font-bold text-white">
                      {removal.tribunoName} <span className="text-slate-500 font-normal">· Tribuno de {removal.polisName}</span>
                    </p>
                    <p className="text-[10px] uppercase font-bold tracking-widest text-amber-400">
                      {TRIBUNO_REMOVAL_GROUND_LABELS[removal.ground] ?? removal.ground}
                    </p>
                    <p className="text-xs text-slate-300 break-words">{removal.reason}</p>
                    <p className="text-[10px] text-slate-500 font-mono">Proposta de {removal.proposedByName}</p>
                    <p className="text-[10px] uppercase font-bold text-slate-400">
                      {summary.voted} de {summary.total} votaram · decide com {summary.majority} no mesmo lado
                    </p>
                    {expired ? (
                      <p className="text-[11px] text-slate-500 font-mono">Prazo encerrado. Apurando o resultado...</p>
                    ) : summary.isTarget ? (
                      <p className="text-[11px] text-slate-500 font-mono">Você é o Tribuno desta votação e não vota sobre si.</p>
                    ) : !summary.isEligible ? (
                      <p className="text-[11px] text-slate-500 font-mono">Você não integra o roster votante desta votação.</p>
                    ) : summary.alreadyVoted ? (
                      <p className="text-sm text-emerald-400 font-mono">Voto registrado. Aguardando os demais.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {BALLOT_BUTTONS.map(({ ballot, label, className }) => (
                          <button
                            key={ballot}
                            type="button"
                            disabled={votingId === removal.id}
                            onClick={() => handleVote(removal.id, removal.tribunoName, ballot)}
                            className={`${className} disabled:opacity-50 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {withTribuno.length === 0 ? (
            <p className="text-xs text-slate-500 font-mono">Nenhuma Pólis deste reino tem Tribuno em exercício.</p>
          ) : (
            withTribuno.map((polis) => {
              const tribunoUid = polis.tribunoUid as string;
              const tribunoName = names[tribunoUid] ?? 'Tribuno';
              const formOpen = openFormId === polis.id;
              return (
                <div key={polis.id} className="p-4 cmd-card">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-white">{polis.name}</p>
                    <span className="text-[10px] text-slate-500 font-mono">Tribuno: {tribunoName}</span>
                  </div>

                  {openByPolis.has(polis.id) ? (
                    <p className="text-[11px] text-rose-400 font-mono mt-2">Votação de destituição em andamento (acima).</p>
                  ) : tribunoUid === currentUid ? (
                    <p className="text-[11px] text-slate-500 font-mono mt-2">Você é o Tribuno desta Pólis. Para deixar o cargo, renuncie no painel do Tribuno.</p>
                  ) : !formOpen ? (
                    <button
                      type="button"
                      onClick={() => {
                        setOpenFormId(polis.id);
                        setDraft(EMPTY_DRAFT);
                      }}
                      className="mt-2 bg-black/40 border border-white/10 hover:border-rose-500/40 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest text-slate-300 hover:text-rose-300"
                    >
                      Propor destituição
                    </button>
                  ) : (
                    <div className="flex flex-col gap-3 mt-3">
                      {ownCountryCode !== countryCode && (
                        <p className="text-[11px] text-amber-300/80">
                          Esta Pólis é de outro país. Seu Conselho só decide aqui se for a Metrópole de uma Colônia sem Conselho próprio; senão a API recusa.
                        </p>
                      )}
                      <textarea
                        placeholder="Justificativa por escrito (vai para todos os Conselheiros e para o Tribuno)"
                        value={draft.reason}
                        maxLength={2000}
                        disabled={submitting}
                        onChange={(e) => setDraft((prev) => ({ ...prev, reason: e.target.value }))}
                        className="bg-black/50 border border-white/10 rounded-lg text-sm text-white px-3 py-2 outline-none resize-none h-20"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handlePropose(polis)}
                          className="bg-rose-600 hover:bg-rose-500 disabled:opacity-50 px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest text-white flex items-center gap-2"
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
