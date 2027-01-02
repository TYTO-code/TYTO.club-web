import { formatDracmas } from '../utils/dracmas';
import { useEffect, useMemo, useState } from 'react';
import { Briefcase, Coins, FileText, Gavel, Landmark, LayoutDashboard, Loader2, Scale, ShieldOff, Trophy, UserPlus, Users, X } from 'lucide-react';
import PanelSections from '../components/PanelSections';
import Navbars from '../components/navbars.tsx';
import { useMyPolis } from '../hooks/useMyPolis';
import { usePolisRoster } from '../hooks/usePolisRoster';
import { usePolisPot } from '../hooks/usePolisPot';
import { usePolisBudgetRequests } from '../hooks/usePolisBudgetRequests';
import { usePolisMediations } from '../hooks/usePolisMediations';
import { usePolisCouncilRequests } from '../hooks/usePolisCouncilRequests';
import { usePolisMissions } from '../hooks/usePolisMissions';
import { nominateOperationalRole, removeOperationalRole } from '../services/polisService';
import { proposePolisBudgetRequest, resolvePolisBudgetRequestIfDue } from '../services/polisPotService';
import { resolvePolisCouncilRequestIfDue } from '../services/polisCouncilRequestService';
import { createNotification } from '../services/notificationService';
import { useAlertModal } from '../components/AlertModalProvider';
import { useCountryOptions } from '../hooks/useCountryOptions';
import DisputeVotingQueue from '../components/council/DisputeVotingQueue';
import OfficePrizeCard from '../components/office-prize/OfficePrizeCard';
import PolisMediationPanel from '../components/tribuno/PolisMediationPanel';
import PolisCouncilRequestsPanel from '../components/tribuno/PolisCouncilRequestsPanel';
import PolisLocalMissionsPanel from '../components/tribuno/PolisLocalMissionsPanel';
import PolisProjectsPanel from '../components/tribuno/PolisProjectsPanel';
import PolisFomentoPanel from '../components/tribuno/PolisFomentoPanel';
import PolisReservaPanel from '../components/tribuno/PolisReservaPanel';
import MandateHistoryPanel from '../components/council/MandateHistoryPanel';
import TribunoMandateCard from '../components/tribuno/TribunoMandateCard';
import PolisSemesterReportPanel from '../components/tribuno/PolisSemesterReportPanel';
import CommunityEventPanel from '../components/CommunityEventPanel';

interface TribunoPanelProps {
  userData: { uid?: string; id?: string; name?: string; admin?: boolean };
}

function toMillis(value: unknown): number | null {
  if (value && typeof value === 'object' && 'toMillis' in value) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return null;
}

const REQUEST_STATUS_LABEL: Record<string, string> = {
  pending_approval: 'Pendente',
  approved: 'Aprovado',
  vetoed: 'Vetado',
};

// Janela em que uma solicitação pendente é tratada como urgente (perto da
// resolução automática por silêncio) — mesmo limiar usado só pro destaque
// visual, não altera a regra de negócio de quando ela de fato resolve.
const URGENT_WINDOW_MS = 6 * 60 * 60 * 1000;

function formatTimeLeft(closesAtMs: number, nowMs: number): string {
  const diffMs = closesAtMs - nowMs;
  if (diffMs <= 0) return 'vencendo agora';
  const hours = Math.ceil(diffMs / (60 * 60 * 1000));
  if (hours < 1) return 'menos de 1h';
  return `expira em ${hours}h`;
}


export default function TribunoPanel({ userData }: TribunoPanelProps) {
  const COUNTRY_OPTIONS = useCountryOptions();
  const uid = userData?.uid || userData?.id;
  const isAdmin = userData?.admin === true;
  const { showAlert } = useAlertModal();
  const { myPolis, loading: loadingPolis } = useMyPolis(uid);
  // Só Tribunos de fato — sem bypass de admin/"modo admin", por pedido explícito: esta página é
  // restrita mesmo pra quem administra a plataforma, mesmo princípio já usado no Conselheiro.
  const hasAccess = !!myPolis;
  const activePolis = myPolis;

  const { roster, loading: loadingRoster } = usePolisRoster(activePolis?.id);
  const { pot, loading: loadingPot } = usePolisPot(activePolis?.id);
  const { requests: budgetRequests, loading: loadingBudgetRequests } = usePolisBudgetRequests(activePolis?.id);
  const { mediations, loading: loadingMediations } = usePolisMediations(activePolis?.id);
  const { requests: councilRequests, loading: loadingCouncilRequests } = usePolisCouncilRequests(activePolis?.id);
  const { missions: localMissions, loading: loadingLocalMissions } = usePolisMissions(activePolis?.id);

  const [nomineeUid, setNomineeUid] = useState('');
  const [roleInput, setRoleInput] = useState('');
  const [isNominating, setIsNominating] = useState(false);
  const [removingUid, setRemovingUid] = useState<string | null>(null);
  const [nominationFlash, setNominationFlash] = useState<{ id: number; name: string; role: string } | null>(null);

  // Some sozinho depois de alguns segundos — é um toast inline, não um estado permanente do card.
  useEffect(() => {
    if (!nominationFlash) return;
    const timer = setTimeout(() => setNominationFlash(null), 5000);
    return () => clearTimeout(timer);
  }, [nominationFlash]);

  // "Agora" pra destacar solicitações perto do vencimento (URGENT_WINDOW_MS) — mora em state
  // atualizado por efeito, não em `Date.now()` direto no render (impuro).
  const [nowMs, setNowMs] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNowMs(Date.now());
    const immediate = setTimeout(tick, 0);
    const interval = setInterval(tick, 60000);
    return () => {
      clearTimeout(immediate);
      clearInterval(interval);
    };
  }, []);

  const [requestAmount, setRequestAmount] = useState('');
  const [requestJustification, setRequestJustification] = useState('');
  const [isRequestingBudget, setIsRequestingBudget] = useState(false);

  // Não há Cloud Functions neste repo — a aprovação automática por silêncio
  // (Art. 1º nota¹) só dispara quando um admin passa por aqui, mesmo padrão
  // já usado em `Eleicoes.tsx` pra `resolveEleicaoIfDue`.
  useEffect(() => {
    if (!isAdmin || !uid) return;
    budgetRequests.forEach((request) => {
      const closesAtMs = toMillis(request.closesAt);
      if (request.status === 'pending_approval' && closesAtMs && Date.now() >= closesAtMs) {
        resolvePolisBudgetRequestIfDue(request.id, uid).catch((error) =>
          console.error('Erro ao resolver solicitação de orçamento vencida:', error)
        );
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, uid, budgetRequests.map((request) => `${request.id}:${request.status}`).join(',')]);

  // Mesmo mecanismo acima, pra `estrutura_administrativa` (Art. 5º §4º) — as
  // outras duas naturezas de solicitação nunca resolvem por silêncio (§5º).
  useEffect(() => {
    if (!isAdmin || !uid) return;
    councilRequests.forEach((request) => {
      const closesAtMs = toMillis(request.closesAt);
      if (request.status === 'pending_approval' && closesAtMs && Date.now() >= closesAtMs) {
        resolvePolisCouncilRequestIfDue(request.id, uid).catch((error) =>
          console.error('Erro ao resolver solicitação ao Conselho vencida:', error)
        );
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, uid, councilRequests.map((request) => `${request.id}:${request.status}`).join(',')]);

  const operationalRoles = useMemo(() => activePolis?.operationalRoles ?? [], [activePolis]);
  const nominatedUids = useMemo(() => new Set(operationalRoles.map((entry) => entry.uid)), [operationalRoles]);
  const availableRoster = useMemo(
    () => roster.filter((member) => !nominatedUids.has(member.uid)),
    [roster, nominatedUids]
  );

  const countryLabel = activePolis
    ? COUNTRY_OPTIONS.find((option) => option.code === activePolis.countryCode)?.label ?? activePolis.countryCode
    : null;

  async function handleNominate(event: React.FormEvent) {
    event.preventDefault();
    if (!activePolis) return;

    const member = roster.find((entry) => entry.uid === nomineeUid);
    const role = roleInput.trim();
    if (!member || !role) {
      showAlert('Selecione um membro e informe a função.', { type: 'warning' });
      return;
    }

    setIsNominating(true);
    try {
      await nominateOperationalRole(activePolis.id, operationalRoles, {
        uid: member.uid,
        name: member.name,
        role,
      });
      await createNotification({
        userId: member.uid,
        title: 'Você foi nomeado responsável operacional',
        message: `${userData?.name ?? 'O Tribuno'} nomeou você como "${role}" em ${activePolis.name}.`,
        type: 'info',
      });
      setNomineeUid('');
      setRoleInput('');
      setNominationFlash({ id: Date.now(), name: member.name, role });
      showAlert('Nomeação registrada.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível registrar a nomeação.', { type: 'error' });
    } finally {
      setIsNominating(false);
    }
  }

  async function handleRemove(entryUid: string) {
    if (!activePolis) return;
    setRemovingUid(entryUid);
    try {
      await removeOperationalRole(activePolis.id, operationalRoles, entryUid);
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível remover a nomeação.', { type: 'error' });
    } finally {
      setRemovingUid(null);
    }
  }

  async function handleRequestBudget(event: React.FormEvent) {
    event.preventDefault();
    if (!activePolis || !uid) return;

    const amount = Number(requestAmount);
    const justification = requestJustification.trim();
    if (!Number.isInteger(amount) || amount <= 0 || !justification) {
      showAlert('Informe um valor inteiro maior que zero e uma justificativa.', { type: 'warning' });
      return;
    }

    setIsRequestingBudget(true);
    try {
      await proposePolisBudgetRequest({
        polisId: activePolis.id,
        polisName: activePolis.name,
        countryCode: activePolis.countryCode,
        proposedByUid: uid,
        proposedByName: userData?.name ?? 'Tribuno',
        amount,
        justification,
      });
      setRequestAmount('');
      setRequestJustification('');
      showAlert('Solicitação enviada ao Conselho.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível enviar a solicitação.', { type: 'error' });
    } finally {
      setIsRequestingBudget(false);
    }
  }

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-emerald-500/30">
      <div className="bg-grid-fade" />

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="flex items-center gap-3 mb-2">
          <Gavel className="w-7 h-7 text-emerald-400" />
          <h1 className="glitch-text text-2xl sm:text-3xl font-black uppercase tracking-tight text-white" data-text="Painel do Tribuno">
            Painel do Tribuno
          </h1>
        </div>
        <p className="text-sm text-slate-500 mb-8">
          Autogoverno local da Polis - poderes exclusivos do Tribuno (Carta Institucional, Art. V;{' '}
          <span className="font-mono">docs/ADMINISTRACAO_POLIS.md</span>).
        </p>

        {loadingPolis ? (
          <div className="flex items-center gap-2 text-sm text-slate-500 font-mono">
            <Loader2 className="w-4 h-4 animate-spin" /> Carregando...
          </div>
        ) : !hasAccess ? (
          <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-8 flex flex-col items-center text-center gap-3">
            <ShieldOff className="w-8 h-8 text-slate-500" />
            <p className="text-sm text-slate-400 max-w-md">
              Este painel é restrito a quem exerce o cargo de Tribuno de uma Polis. Você não está em
              exercício no momento - veja a página Eleições para acompanhar a próxima vaga.
            </p>
          </div>
        ) : (
          <PanelSections accent="emerald" label="Seções do painel do Tribuno" sections={[
            {
              id: 'visao',
              label: 'Visão geral',
              icon: LayoutDashboard,
              content: (
                <>
                <div className="grid gap-6 lg:grid-cols-3 items-stretch">
                  <div className="hud-panel-cyan p-6">
                    <p className="hud-label text-cyan-400 mb-1">Polis em exercício</p>
                    <h2 className="text-xl font-black text-white">{activePolis.name}</h2>
                    <p className="text-xs text-slate-500 font-mono mt-1">{countryLabel}</p>
                  </div>
                  {uid && <TribunoMandateCard polis={activePolis} currentUid={uid} />}
                  <a
                    href="/polis-ranking"
                    className="hud-corners-amber bg-white/[0.03] border border-amber-500/15 hover:border-amber-500/40 p-6 flex items-center gap-3 transition-colors"
                  >
                    <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-white">Ranking de Prosperidade (IPP)</p>
                      <p className="text-xs text-slate-500">
                        Placar parcial - Qualidade da Mediação e Pontualidade da Prestação de Contas têm dado real hoje (Art. 9º).
                      </p>
                    </div>
                  </a>
                </div>
                <OfficePrizeCard countryCode={activePolis.countryCode} />
                </>
              ),
            },
            {
              id: 'orcamento',
              label: 'Orçamento',
              icon: Coins,
              content: (
                <>
                  <div className="hud-panel-cyan p-6">
                    <h3 className="hud-label text-cyan-400 mb-1">
                      <Coins className="w-3.5 h-3.5" />
                      Orçamento da Polis
                    </h3>
                    <p className="text-xs text-slate-500 mb-3">
                      Uso exclusivo do Tribuno; aumento depende de aprovação do Conselho, financiada por
                      transferência do Pote Nacional do país (Art. 1º).
                    </p>
                    <div className="holo-divider mb-4" />

                    {loadingPot ? (
                      <p className="text-sm text-slate-500 font-mono mb-4">Carregando...</p>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
                        <div className="p-3 cmd-card">
                          <p className="text-[10px] uppercase tracking-widest text-slate-500">Saldo</p>
                          <p className="neon-text text-lg font-black font-dracma">{formatDracmas(pot?.balance ?? 0)}</p>
                        </div>
                        <div className="p-3 cmd-card">
                          <p className="text-[10px] uppercase tracking-widest text-slate-500">Reservado</p>
                          <p className="text-lg font-black text-slate-300 font-dracma">{formatDracmas(pot?.reserved ?? 0)}</p>
                        </div>
                        <div className="relative overflow-hidden bg-black/30 border border-emerald-500/10 rounded-lg p-3">
                          <p className="text-[10px] uppercase tracking-widest text-emerald-400">Disponível</p>
                          <p className="text-lg font-black text-emerald-300 font-dracma">
                            {formatDracmas(((pot?.balance ?? 0) - (pot?.reserved ?? 0)))}
                          </p>
                          <div className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-yellow-300 bg-[length:200%_100%] animate-[holo-shift_6s_linear_infinite]" />
                        </div>
                      </div>
                    )}

                    <form onSubmit={handleRequestBudget} className="flex flex-col sm:flex-row gap-3 mb-5">
                      <input
                        type="number"
                        min={1}
                        step={1}
                        placeholder="Valor em Dracmas"
                        value={requestAmount}
                        onChange={(event) => setRequestAmount(event.target.value)}
                        disabled={isRequestingBudget}
                        className="sm:w-40 bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-white h-11 px-3 outline-none transition-all disabled:opacity-50"
                      />
                      <input
                        type="text"
                        placeholder="Justificativa pro Conselho"
                        value={requestJustification}
                        onChange={(event) => setRequestJustification(event.target.value)}
                        disabled={isRequestingBudget}
                        className="flex-1 bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-white h-11 px-3 outline-none transition-all disabled:opacity-50"
                      />
                      <button
                        type="submit"
                        disabled={isRequestingBudget || !requestAmount || !requestJustification.trim()}
                        className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-5 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center justify-center gap-2"
                      >
                        {isRequestingBudget ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Solicitar'}
                      </button>
                    </form>

                    {loadingBudgetRequests ? (
                      <p className="text-sm text-slate-500 font-mono">Carregando...</p>
                    ) : budgetRequests.length === 0 ? (
                      <p className="text-sm text-slate-500 font-mono">Nenhuma solicitação de orçamento ainda.</p>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {budgetRequests.map((request) => {
                          const closesAtMs = toMillis(request.closesAt);
                          const isUrgent =
                            request.status === 'pending_approval' &&
                            closesAtMs !== null &&
                            nowMs !== null &&
                            closesAtMs - nowMs <= URGENT_WINDOW_MS;

                          return (
                            <div
                              key={request.id}
                              className="p-3 flex flex-col gap-2 cmd-card"
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                <div>
                                  <p className="text-sm font-bold text-slate-200">
                                    {formatDracmas(request.amount)}
                                    <span className="text-slate-500 font-normal"> - {request.justification}</span>
                                  </p>
                                  {request.status === 'vetoed' && request.vetoReason && (
                                    <p className="text-xs text-red-400 mt-1">Motivo: {request.vetoReason}</p>
                                  )}
                                  {isUrgent && closesAtMs !== null && nowMs !== null && (
                                    <p className="text-[10px] font-mono uppercase tracking-widest text-orange-400 mt-1">
                                      {formatTimeLeft(closesAtMs, nowMs)}
                                    </p>
                                  )}
                                </div>
                                <span
                                  className={`text-[10px] uppercase tracking-widest font-bold px-2 py-1 rounded-md w-fit ${
                                    request.status === 'approved'
                                      ? 'bg-emerald-500/10 text-emerald-400'
                                      : request.status === 'vetoed'
                                      ? 'bg-red-500/10 text-red-400'
                                      : isUrgent
                                      ? 'bg-orange-500/10 text-orange-300'
                                      : 'bg-amber-500/10 text-amber-400'
                                  }`}
                                >
                                  {REQUEST_STATUS_LABEL[request.status] ?? request.status}
                                  {request.autoApproved ? ' · por silêncio' : ''}
                                </span>
                              </div>
                              {/* `SparkEffect` cobre a página inteira caindo do rodapé do Navbar — não cabe
                                  aqui dentro de um card inline (estufaria a altura rolável da página). Só o
                                  padrão de risco + pulso de opacidade contido aqui. */}
                              {isUrgent && <div className="hazard-stripes animate-pulse h-[3px] rounded-full" />}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              ),
            },
            {
              id: 'equipe',
              label: 'Equipe',
              icon: Users,
              content: (
                <>
                  <div className="hud-panel-cyan p-6">
                    <h3 className="hud-label text-cyan-400 mb-3">
                      <Users className="w-3.5 h-3.5" />
                      Roster da Polis
                    </h3>
                    {loadingRoster ? (
                      <p className="text-sm text-slate-500 font-mono">Carregando...</p>
                    ) : roster.length === 0 ? (
                      <p className="text-sm text-slate-500 font-mono">Nenhum membro filiado a esta Polis ainda.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="text-left text-[10px] uppercase tracking-widest text-slate-500 border-b border-white/10">
                              <th className="py-2 pr-4 font-bold">Membro</th>
                              <th className="py-2 pr-4 font-bold">Patente</th>
                            </tr>
                          </thead>
                          <tbody>
                            {roster.map((member) => (
                              <tr key={member.uid} className="border-b border-white/5 last:border-0">
                                <td className="py-2 pr-4 text-slate-200 font-bold flex items-center gap-2">
                                  {member.photoUrl ? (
                                    <img src={member.photoUrl} alt={member.name} className="w-6 h-6 rounded-full object-cover" />
                                  ) : (
                                    <div className="w-6 h-6 rounded-full bg-purple-600/20 border border-purple-500/30" />
                                  )}
                                  {member.name}
                                </td>
                                <td className="py-2 pr-4 font-mono text-slate-400">{member.tier}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                  <div className="hud-panel-cyan p-6">
                    <h3 className="hud-label text-cyan-400 mb-1">
                      <UserPlus className="w-3.5 h-3.5" />
                      Responsáveis operacionais
                    </h3>
                    <p className="text-xs text-slate-500 mb-4">
                      Nomeação de responsáveis operacionais locais - poder exclusivo, sem aprovação do Conselho
                      (Art. 2º §2º-§3º).
                    </p>

                    {nominationFlash && (
                      <div
                        key={nominationFlash.id}
                        className="glitch-flash bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-4 py-3 flex items-center gap-3 mb-5"
                      >
                        <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_1px_rgba(52,211,153,0.7)] shrink-0" />
                        <div>
                          <p className="text-sm font-bold text-white">Nomeação registrada</p>
                          <p className="text-xs text-slate-400">
                            {nominationFlash.name} agora responde por "{nominationFlash.role}".
                          </p>
                        </div>
                      </div>
                    )}

                    <form onSubmit={handleNominate} className="flex flex-col sm:flex-row gap-3 mb-5">
                      <select
                        value={nomineeUid}
                        onChange={(event) => setNomineeUid(event.target.value)}
                        disabled={isNominating}
                        className="flex-1 bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-slate-200 h-11 px-3 outline-none transition-all cursor-pointer disabled:opacity-50"
                      >
                        <option value="">Selecione um membro...</option>
                        {availableRoster.map((member) => (
                          <option key={member.uid} value={member.uid}>{member.name}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder="Função (ex: Comercial do Senatus)"
                        value={roleInput}
                        onChange={(event) => setRoleInput(event.target.value)}
                        disabled={isNominating}
                        className="flex-1 bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-white h-11 px-3 outline-none transition-all disabled:opacity-50"
                      />
                      <button
                        type="submit"
                        disabled={isNominating || !nomineeUid || !roleInput.trim()}
                        className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-5 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center justify-center gap-2"
                      >
                        {isNominating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Nomear'}
                      </button>
                    </form>

                    {operationalRoles.length === 0 ? (
                      <p className="text-sm text-slate-500 font-mono">Nenhum responsável operacional nomeado ainda.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {operationalRoles.map((entry) => (
                          <span
                            key={entry.uid}
                            className="chip-slate"
                          >
                            {entry.name}
                            <span className="text-emerald-400 font-normal">{entry.role}</span>
                            <button
                              type="button"
                              disabled={removingUid === entry.uid}
                              onClick={() => handleRemove(entry.uid)}
                              className="text-slate-500 hover:text-red-400 disabled:opacity-50 transition-colors"
                            >
                              {removingUid === entry.uid ? <Loader2 className="w-3 h-3 animate-spin" /> : <X className="w-3 h-3" />}
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ),
            },
            {
              id: 'missoes',
              label: 'Missões',
              icon: Briefcase,
              content: (
                <>
                  <PolisLocalMissionsPanel
                    polis={activePolis}
                    pot={pot}
                    missions={localMissions}
                    loading={loadingLocalMissions}
                    currentUid={uid ?? ''}
                    currentName={userData?.name ?? 'Tribuno'}
                  />
                  <PolisProjectsPanel polisId={activePolis.id} />
                </>
              ),
            },
            {
              id: 'contestacoes',
              label: 'Contestações',
              icon: Gavel,
              content: (
                <>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Quando um membro da sua Polis contesta a conclusão de uma missão, você vota junto com os
                    Conselheiros. Maioria absoluta decide; se aceita, o Dracmas e o XP da missão são estornados e
                    ela reabre (a patente não muda).
                  </p>
                  <DisputeVotingQueue />
                </>
              ),
            },
            {
              id: 'mediacao',
              label: 'Mediação',
              icon: Scale,
              content: (
                <>
                  <PolisMediationPanel
                    polis={activePolis}
                    roster={roster}
                    mediations={mediations}
                    loading={loadingMediations}
                    currentUid={uid ?? ''}
                    currentName={userData?.name ?? 'Tribuno'}
                  />
                  <PolisCouncilRequestsPanel
                    polis={activePolis}
                    requests={councilRequests}
                    loading={loadingCouncilRequests}
                    currentUid={uid ?? ''}
                    currentName={userData?.name ?? 'Tribuno'}
                  />
                </>
              ),
            },
            {
              id: 'fomento',
              label: 'Fomento',
              icon: Landmark,
              content: (
                <>
                  <PolisFomentoPanel polisId={activePolis.id} currentUid={uid ?? ''} currentName={userData?.name ?? 'Tribuno'} />
                  <PolisReservaPanel
                    polisId={activePolis.id}
                    polisName={activePolis.name}
                    countryCode={activePolis.countryCode}
                    currentUid={uid ?? ''}
                    currentName={userData?.name ?? 'Tribuno'}
                  />
                </>
              ),
            },
            {
              id: 'relatorios',
              label: 'Relatórios',
              icon: FileText,
              content: (
                <>
                  <PolisSemesterReportPanel
                    polis={activePolis}
                    currentUid={uid ?? ''}
                    currentName={userData?.name ?? 'Tribuno'}
                  />
                  {uid && (
                    <CommunityEventPanel
                      scope="polis"
                      countryCode={activePolis.countryCode}
                      polisId={activePolis.id}
                      polisName={activePolis.name}
                      currentUid={uid}
                      currentName={userData?.name ?? 'Tribuno'}
                    />
                  )}
                  {uid && <MandateHistoryPanel uid={uid} />}
                </>
              ),
            },
          ]} />
        )}
      </main>
    </div>
  );
}
