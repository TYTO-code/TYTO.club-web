import { Fragment, useState } from 'react';
import { Building2, ClipboardCheck, Inbox, Coins, Crown, Flag, Landmark, LayoutDashboard, Loader2, LogOut, Map, Megaphone, Scale, ShieldOff, Swords, Trophy, Users, Vote } from 'lucide-react';
import PanelSections from '../components/PanelSections';
import PendingVotesInbox from '../components/council/PendingVotesInbox';
import CouncilMissionsPanel from '../components/council-missions/CouncilMissionsPanel';
import OfficePrizeCard from '../components/office-prize/OfficePrizeCard';
import RealmMilestonesPanel from '../components/milestones/RealmMilestonesPanel';
import { usePendingVotes } from '../hooks/usePendingVotes';
import Navbars from '../components/navbars.tsx';
import CouncilCompositionPanel from '../components/council/CouncilCompositionPanel';
import ExclusionVotingPanel from '../components/council/ExclusionVotingPanel';
import ImpeachmentPanel from '../components/council/ImpeachmentPanel';
import MemberRemovalVotingPanel from '../components/council/MemberRemovalVotingPanel';
import VoteMandatePanel from '../components/council/VoteMandatePanel';
import RexMandateDurationBanner from '../components/council/RexMandateDurationBanner';
import MandateHistoryPanel from '../components/council/MandateHistoryPanel';
import ReinoSemesterReportPanel from '../components/council/ReinoSemesterReportPanel';
import FomentoRegioPanel from '../components/council/FomentoRegioPanel';
import CompanyAnalysisPanel from '../components/CompanyAnalysisPanel';
import GuardaPretorianaPanel from '../components/council/GuardaPretorianaPanel';
import ProjectClosurePanel from '../components/council/ProjectClosurePanel';
import ProjectLeaderChangePanel from '../components/council/ProjectLeaderChangePanel';
import TribunoRemovalPanel from '../components/council/TribunoRemovalPanel';
import PolisConflictPanel from '../components/council/PolisConflictPanel';
import ReservaDinheiroRealPanel from '../components/council/ReservaDinheiroRealPanel';
import PolisManagementPanel from '../components/council/PolisManagementPanel';
import DisputeVotingQueue from '../components/council/DisputeVotingQueue';
import PolisBudgetApprovalQueue from '../components/PolisBudgetApprovalQueue';
import PolisCouncilRequestApprovalQueue from '../components/PolisCouncilRequestApprovalQueue';
import PolisMediationContestQueue from '../components/PolisMediationContestQueue';
import { renounceConselheiro, revokeRex } from '../services/conselhoService';
import { openRexElection } from '../services/electionService';
import { useAlertModal } from '../components/AlertModalProvider';
import { useCountryOptions } from '../hooks/useCountryOptions';
import { useCountryProjects } from '../hooks/useCountryProjects';
import { useEnrichedProjectFinancials } from '../hooks/useEnrichedProjectFinancials';
import { useReinoStatus } from '../hooks/useReinoStatus';
import { usePolisList } from '../hooks/usePolisList';
import CommunityEventPanel from '../components/CommunityEventPanel';
import VideoManagementPanel from '../components/council/VideoManagementPanel';
import SalesVoicePanel from '../components/council/SalesVoicePanel';

interface ConselheiroPanelProps {
  userData: { uid?: string; id?: string; name?: string; admin?: boolean; conselheiro?: boolean; dominatium?: boolean; countryCode?: string };
}

export default function ConselheiroPanel({ userData }: ConselheiroPanelProps) {
  const COUNTRY_OPTIONS = useCountryOptions();
  const { showConfirm, showAlert } = useAlertModal();
  const uid = userData?.uid || userData?.id;
  const isConselheiro = userData?.conselheiro === true;
  const isRex = userData?.dominatium === true;
  // Restrito a Conselheiros de fato — sem bypass de admin, por pedido explícito.
  const hasAccess = isConselheiro;
  const countryLabel = userData?.countryCode
    ? COUNTRY_OPTIONS.find((option) => option.code === userData.countryCode)?.label ?? userData.countryCode
    : null;

  const { projects: territoryProjects, loading: loadingProjects } = useCountryProjects(userData?.countryCode);
  const { projects: analyzedProjects, externalDataAvailable } = useEnrichedProjectFinancials(territoryProjects);
  const [isRenouncing, setIsRenouncing] = useState(false);
  const [isRenouncingRex, setIsRenouncingRex] = useState(false);
  const [isOpeningRexElection, setIsOpeningRexElection] = useState(false);

  // Colônias administradas por este reino como Metrópole (docs/COLONIAS_E_METROPOLES.md Art. 3º) —
  // painéis territoriais abaixo trocam de país conforme a aba selecionada, sem duplicar UI por Colônia.
  const { statuses: reinoStatuses } = useReinoStatus();
  const administeredColonies = Object.values(reinoStatuses).filter(
    (status) => status.isColonia && status.metropoleCountryCode === userData?.countryCode
  );
  const [selectedCountryCode, setSelectedCountryCode] = useState<string | null>(null);
  const activeCountryCode = selectedCountryCode ?? userData?.countryCode;
  const activeCountryLabel = activeCountryCode
    ? COUNTRY_OPTIONS.find((option) => option.code === activeCountryCode)?.label ?? activeCountryCode
    : null;
  const { polisList } = usePolisList();
  const pending = usePendingVotes(hasAccess);
  const pendingCount = pending.data?.conselho.length ?? 0;

  async function handleRenounceRex() {
    if (!uid) return;
    const confirmed = await showConfirm('Renunciar ao cargo de Rex? Efeito imediato (Art. II, "Renúncia").', { confirmLabel: 'Renunciar', tone: 'danger' });
    if (!confirmed) return;

    setIsRenouncingRex(true);
    try {
      await revokeRex(uid, 'renuncia');
      showAlert('Renúncia ao cargo de Rex registrada.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível renunciar.', { type: 'error' });
    } finally {
      setIsRenouncingRex(false);
    }
  }

  async function handleOpenRexElection() {
    if (!uid || !userData?.countryCode) return;
    setIsOpeningRexElection(true);
    try {
      await openRexElection({ countryCode: userData.countryCode, openedByUid: uid, openedByName: userData.name ?? 'Conselheiro' });
      showAlert('Eleição de Rex aberta.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível abrir a eleição.', { type: 'error' });
    } finally {
      setIsOpeningRexElection(false);
    }
  }

  async function handleRenounce() {
    if (!uid || !userData?.countryCode) return;
    const confirmed = await showConfirm(
      'Renunciar à cadeira de Conselheiro? Efeito imediato, sem possibilidade de desfazer (Art. IV).',
      { confirmLabel: 'Renunciar', tone: 'danger' }
    );
    if (!confirmed) return;

    setIsRenouncing(true);
    try {
      await renounceConselheiro(uid, userData.countryCode, userData.name ?? 'Conselheiro');
      showAlert('Renúncia registrada.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível renunciar.', { type: 'error' });
    } finally {
      setIsRenouncing(false);
    }
  }

  // Seletor de Colônias administradas (Art. 3º): vale para as seções territoriais e econômicas.
  const territorySelector =
    administeredColonies.length > 0 ? (
              <div>
                <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-amber-400" />
                  Território administrado
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
                  <button
                    type="button"
                    onClick={() => setSelectedCountryCode(null)}
                    className={`text-left hud-corners-cyan bg-white/[0.03] border p-4 transition-colors ${
                      activeCountryCode === userData?.countryCode ? 'border-violet-500/50 bg-violet-500/[0.06]' : 'border-violet-500/15 hover:border-violet-500/30'
                    }`}
                  >
                    <p className="text-sm font-bold text-white mb-2">{countryLabel}</p>
                    <p className="text-xs text-slate-400">Meu reino</p>
                  </button>
                  {administeredColonies.map((colonia) => {
                    const coloniaLabel = COUNTRY_OPTIONS.find((option) => option.code === colonia.countryCode)?.label ?? colonia.countryCode;
                    const coloniaPolisCount = polisList.filter((polis) => polis.countryCode === colonia.countryCode).length;
                    const progressPercent = Math.min(100, (colonia.activeMemberCount / 10) * 100);
                    const isActive = activeCountryCode === colonia.countryCode;
                    return (
                      <button
                        key={colonia.countryCode}
                        type="button"
                        onClick={() => setSelectedCountryCode(colonia.countryCode)}
                        className={`text-left hud-corners-amber bg-white/[0.03] border p-4 transition-colors ${
                          isActive ? 'border-amber-500/50 bg-amber-500/[0.06]' : 'border-amber-500/15 hover:border-amber-500/30'
                        }`}
                      >
                        <p className="text-sm font-bold text-white mb-2">{coloniaLabel}</p>
                        <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                          <Users className="w-3.5 h-3.5 text-amber-400" />
                          <span className="font-mono">{colonia.activeMemberCount}/10 membros ativos</span>
                        </div>
                        <div className="w-full h-1.5 bg-black/40 rounded-full overflow-hidden mb-2">
                          <div className="h-full bg-amber-500" style={{ width: `${progressPercent}%` }} />
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-400">
                          <Building2 className="w-3.5 h-3.5 text-amber-400" />
                          <span className="font-mono">{coloniaPolisCount} Polis</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
                {activeCountryCode !== userData?.countryCode && (
                  <p className="text-xs text-amber-300">
                    Administrando {activeCountryLabel} como Metrópole (Art. 3º) - em nome do Conselho de {countryLabel}.
                  </p>
                )}
              </div>
    ) : null;

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-red-500/30">
      <div className="bg-grid-fade" />

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="flex items-center gap-3 mb-2">
          <Landmark className="w-7 h-7 text-red-400" />
          <h1 className="glitch-text text-2xl sm:text-3xl font-black uppercase tracking-tight text-white" data-text="Painel do Conselheiro">
            Painel do Conselheiro
          </h1>
        </div>
        <p className="text-sm text-slate-500 mb-8">
          Governo do reino - Conselho Régio (Carta Institucional, Art. III;{' '}
          <span className="font-mono">docs/ADMINISTRACAO_REINO.md</span>).
        </p>

        {!hasAccess ? (
          <div className="glitch-flash hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-8 flex flex-col items-center text-center gap-3">
            <ShieldOff className="w-8 h-8 text-slate-500" />
            <p className="text-sm text-slate-400 max-w-md">
              Este painel é restrito a Conselheiros em exercício. Você não ocupa uma cadeira no
              momento - veja a página Eleições para acompanhar a próxima vaga.
            </p>
          </div>
        ) : (
          <PanelSections accent="red" label="Seções do painel do Conselheiro" sections={[
            {
              id: 'missoes',
              label: 'Missões',
              icon: Swords,
              content: (
                <>
                  {territorySelector}
                  {activeCountryCode && <CouncilMissionsPanel key={activeCountryCode} countryCode={activeCountryCode} />}
                </>
              ),
            },
            {
              id: 'pendencias',
              label: pendingCount > 0 ? `Pendências (${pendingCount})` : 'Pendências',
              icon: Inbox,
              content: (
                <PendingVotesInbox
                  role="conselho"
                  data={pending.data}
                  loading={pending.loading}
                  error={pending.error}
                  onRefresh={pending.refresh}
                />
              ),
            },
            {
              id: 'visao',
              label: 'Visão geral',
              icon: LayoutDashboard,
              content: (
                <>
                  <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Meu status</p>
                      <p className="text-sm font-bold text-white">
                        Conselheiro - {countryLabel ?? 'país não definido'}
                        {isRex && <span className="ml-2 text-amber-400">· Rex em exercício</span>}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      {isRex && (
                        <button
                          type="button"
                          disabled={isRenouncingRex}
                          onClick={handleRenounceRex}
                          className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-400 hover:text-amber-300 disabled:opacity-50 transition-colors"
                        >
                          {isRenouncingRex ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
                          <span className="glitch-text" data-text="Renunciar a Rex">Renunciar a Rex</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isRenouncing}
                        onClick={handleRenounce}
                        className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-rose-400 hover:text-rose-300 disabled:opacity-50 transition-colors"
                      >
                        {isRenouncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
                        <span className="glitch-text" data-text="Renunciar">Renunciar</span>
                      </button>
                    </div>
                  </div>
                  {userData?.countryCode && <RexMandateDurationBanner countryCode={userData.countryCode} currentUid={uid ?? ''} currentName={userData?.name ?? 'Conselheiro'} />}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <a href="/eleicoes" className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/15 hover:border-cyan-500/40 p-5 flex items-center gap-3 transition-colors">
                      <Vote className="w-5 h-5 text-violet-400 shrink-0" />
                      <div>
                        <p className="text-sm font-bold text-white">Eleições</p>
                        <p className="text-xs text-slate-500">Candidaturas e votação em andamento.</p>
                      </div>
                    </a>
                    <a href="/polis-ranking" className="hud-corners-amber bg-white/[0.03] border border-amber-500/15 hover:border-amber-500/40 p-5 flex items-center gap-3 transition-colors">
                      <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
                      <div>
                        <p className="text-sm font-bold text-white">Ranking de Prosperidade (IPP)</p>
                        <p className="text-xs text-slate-500">Placar parcial das Polis do reino.</p>
                      </div>
                    </a>
                    <button
                      type="button"
                      disabled={isOpeningRexElection}
                      onClick={handleOpenRexElection}
                      className="hud-corners-amber bg-white/[0.03] border border-amber-500/15 hover:border-amber-500/40 disabled:opacity-50 p-5 flex items-center gap-3 transition-colors text-left"
                    >
                      {isOpeningRexElection ? <Loader2 className="w-5 h-5 text-amber-400 shrink-0 animate-spin" /> : <Crown className="w-5 h-5 text-amber-400 shrink-0" />}
                      <div>
                        <p className="text-sm font-bold text-white">Abrir eleição de Rex</p>
                        <p className="text-xs text-slate-500">Anual obrigatória ou reposição - só entre Conselheiros (Art. II).</p>
                      </div>
                    </button>
                  </div>
                  {isRex && (
                    <a
                      href="/dominatium"
                      className="hud-corners-cyan bg-cyan-500/[0.06] border border-cyan-500/20 hover:border-cyan-500/40 p-5 flex items-center gap-3 transition-colors"
                    >
                      <Landmark className="w-5 h-5 text-violet-400 shrink-0" />
                      <div>
                        <p className="text-sm font-bold text-white">Central do Rex - Dominatium</p>
                        <p className="text-xs text-slate-500">Aprovação de emissão nacional e contestações econômicas.</p>
                      </div>
                    </a>
                  )}
                  <OfficePrizeCard countryCode={userData?.countryCode} />
                </>
              ),
            },
            {
              id: 'projetos',
              label: 'Projetos',
              icon: Flag,
              content: (
                <>
                  {territorySelector}
                  {activeCountryCode && <RealmMilestonesPanel key={activeCountryCode} countryCode={activeCountryCode} />}
                </>
              ),
            },
            {
              id: 'conselho',
              label: 'Conselho',
              icon: Scale,
              content: (
                <>
                  <CouncilCompositionPanel />
                  <ExclusionVotingPanel />
                  <ImpeachmentPanel
                    countryCode={userData?.countryCode}
                    currentUid={uid}
                    currentName={userData?.name}
                    isRex={isRex}
                  />
                  <MemberRemovalVotingPanel currentUid={uid} />
                  {userData?.countryCode && uid && (
                    <VoteMandatePanel countryCode={userData.countryCode} currentUid={uid} currentName={userData?.name ?? 'Conselheiro'} isRex={isRex} />
                  )}
                  {uid && <MandateHistoryPanel uid={uid} />}
                </>
              ),
            },
            {
              id: 'territorio',
              label: 'Território',
              icon: Map,
              content: (
                <>
                  {territorySelector}
                  {/* Uma chave só para o bloco: trocar de Colônia remonta os painéis. Chaves repetidas entre
                      irmãos faziam o React duplicar os painéis a cada atualização. */}
                  <Fragment key={activeCountryCode}>
                  <PolisManagementPanel countryCode={activeCountryCode} ownCountryCode={userData?.countryCode} isAdmin={userData?.admin === true} />
                  {activeCountryCode && uid && (
                    <TribunoRemovalPanel countryCode={activeCountryCode} ownCountryCode={userData?.countryCode} currentUid={uid} polisList={polisList} />
                  )}
                  {activeCountryCode && (
                    <GuardaPretorianaPanel countryCode={activeCountryCode} currentUid={uid ?? ''} currentName={userData?.name ?? 'Conselheiro'} />
                  )}
                  {activeCountryCode && uid && (
                    <PolisConflictPanel countryCode={activeCountryCode} currentUid={uid} currentName={userData?.name ?? 'Conselheiro'} />
                  )}
                  {activeCountryCode && uid && (
                    <ProjectClosurePanel countryCode={activeCountryCode} currentUid={uid} currentName={userData?.name ?? 'Conselheiro'} />
                  )}
                  {activeCountryCode && uid && (
                    <ProjectLeaderChangePanel countryCode={activeCountryCode} currentUid={uid} />
                  )}
                  </Fragment>
                </>
              ),
            },
            {
              id: 'economia',
              label: 'Economia',
              icon: Coins,
              content: (
                <>
                  {territorySelector}
                  {userData?.countryCode && (
                    <CompanyAnalysisPanel projects={analyzedProjects} loading={loadingProjects} externalDataAvailable={externalDataAvailable} polisList={polisList} />
                  )}
                  <Fragment key={activeCountryCode}>
                  {activeCountryCode && (
                    <FomentoRegioPanel countryCode={activeCountryCode} currentUid={uid ?? ''} currentName={userData?.name ?? 'Conselheiro'} isRex={isRex} />
                  )}
                  {activeCountryCode && uid && <ReservaDinheiroRealPanel countryCode={activeCountryCode} currentUid={uid} />}
                  </Fragment>
                </>
              ),
            },
            {
              id: 'aprovacoes',
              label: 'Aprovações',
              icon: ClipboardCheck,
              content: (
                <>
                  <PolisBudgetApprovalQueue approverUid={uid} />
                  <PolisCouncilRequestApprovalQueue decidedByUid={uid} />
                  <PolisMediationContestQueue decidedByUid={uid} />
                  <DisputeVotingQueue />
                </>
              ),
            },
            {
              id: 'comunidade',
              label: 'Comunidade',
              icon: Megaphone,
              content: (
                <>
                  {userData?.countryCode && uid && (
                    <ReinoSemesterReportPanel countryCode={userData.countryCode} currentUid={uid} currentName={userData?.name ?? 'Conselheiro'} />
                  )}
                  {userData?.countryCode && uid && (
                    <CommunityEventPanel
                      scope="national"
                      countryCode={userData.countryCode}
                      currentUid={uid}
                      currentName={userData?.name ?? 'Conselheiro'}
                    />
                  )}
                  {uid && <VideoManagementPanel />}
                  {uid && <SalesVoicePanel scope="global" />}
                </>
              ),
            },
          ]} />
        )}
      </main>
    </div>
  );
}
