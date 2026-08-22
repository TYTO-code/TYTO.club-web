import { useState } from 'react';
import { Crown, Landmark, Loader2, LogOut, ShieldOff, Trophy, Vote } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import CouncilCompositionPanel from '../components/council/CouncilCompositionPanel';
import ExclusionVotingPanel from '../components/council/ExclusionVotingPanel';
import ImpeachmentPanel from '../components/council/ImpeachmentPanel';
import VoteMandatePanel from '../components/council/VoteMandatePanel';
import RexMandateDurationBanner from '../components/council/RexMandateDurationBanner';
import MandateHistoryPanel from '../components/council/MandateHistoryPanel';
import ReinoSemesterReportPanel from '../components/council/ReinoSemesterReportPanel';
import FomentoRegioPanel from '../components/council/FomentoRegioPanel';
import CompanyAnalysisPanel from '../components/CompanyAnalysisPanel';
import GuardaPretorianaPanel from '../components/council/GuardaPretorianaPanel';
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
import { COUNTRY_OPTIONS } from '../constants/countries';
import { useCountryProjects } from '../hooks/useCountryProjects';
import { useEnrichedProjectFinancials } from '../hooks/useEnrichedProjectFinancials';
import CommunityEventPanel from '../components/CommunityEventPanel';

interface ConselheiroPanelProps {
  userData: { uid?: string; id?: string; name?: string; admin?: boolean; conselheiro?: boolean; dominatium?: boolean; countryCode?: string };
}

export default function ConselheiroPanel({ userData }: ConselheiroPanelProps) {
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

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-red-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20" />

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="flex items-center gap-3 mb-2">
          <Landmark className="w-7 h-7 text-red-400" />
          <h1 className="glitch-text text-2xl sm:text-3xl font-black uppercase tracking-tight text-white" data-text="Painel do Conselheiro">
            Painel do Conselheiro
          </h1>
        </div>
        <p className="text-sm text-slate-500 mb-8">
          Governo do reino — Conselho Régio (Carta Institucional, Art. III;{' '}
          <span className="font-mono">docs/ADMINISTRACAO_REINO.md</span>).
        </p>

        {!hasAccess ? (
          <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-8 flex flex-col items-center text-center gap-3">
            <ShieldOff className="w-8 h-8 text-slate-500" />
            <p className="text-sm text-slate-400 max-w-md">
              Este painel é restrito a Conselheiros em exercício. Você não ocupa uma cadeira no
              momento — veja a página Eleições para acompanhar a próxima vaga.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Meu status</p>
                <p className="text-sm font-bold text-white">
                  Conselheiro — {countryLabel ?? 'país não definido'}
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
                    Renunciar a Rex
                  </button>
                )}
                <button
                  type="button"
                  disabled={isRenouncing}
                  onClick={handleRenounce}
                  className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-rose-400 hover:text-rose-300 disabled:opacity-50 transition-colors"
                >
                  {isRenouncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
                  Renunciar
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
                  <p className="text-xs text-slate-500">Anual obrigatória ou reposição — só entre Conselheiros (Art. II).</p>
                </div>
              </button>
            </div>

            <CouncilCompositionPanel />
            <ExclusionVotingPanel />
            <ImpeachmentPanel
              countryCode={userData?.countryCode}
              currentUid={uid}
              currentName={userData?.name}
              isRex={isRex}
            />
            {userData?.countryCode && uid && (
              <VoteMandatePanel countryCode={userData.countryCode} currentUid={uid} currentName={userData?.name ?? 'Conselheiro'} isRex={isRex} />
            )}
            <PolisManagementPanel countryCode={userData?.countryCode} isAdmin={userData?.admin === true} />
            {userData?.countryCode && (
              <CompanyAnalysisPanel projects={analyzedProjects} loading={loadingProjects} externalDataAvailable={externalDataAvailable} />
            )}
            {userData?.countryCode && (
              <FomentoRegioPanel countryCode={userData.countryCode} currentUid={uid ?? ''} currentName={userData?.name ?? 'Conselheiro'} isRex={isRex} />
            )}
            {userData?.countryCode && (
              <GuardaPretorianaPanel countryCode={userData.countryCode} currentUid={uid ?? ''} currentName={userData?.name ?? 'Conselheiro'} />
            )}
            {userData?.countryCode && uid && (
              <PolisConflictPanel countryCode={userData.countryCode} currentUid={uid} currentName={userData?.name ?? 'Conselheiro'} />
            )}
            {userData?.countryCode && uid && <ReservaDinheiroRealPanel countryCode={userData.countryCode} currentUid={uid} />}
            <PolisBudgetApprovalQueue approverUid={uid} />
            <PolisCouncilRequestApprovalQueue decidedByUid={uid} />
            <PolisMediationContestQueue decidedByUid={uid} />
            <DisputeVotingQueue />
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

            {uid && <MandateHistoryPanel uid={uid} />}

            {isRex && (
              <a
                href="/dominatium"
                className="hud-corners-cyan bg-cyan-500/[0.06] border border-cyan-500/20 hover:border-cyan-500/40 p-5 flex items-center gap-3 transition-colors"
              >
                <Landmark className="w-5 h-5 text-violet-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-white">Central do Rex — Dominatium</p>
                  <p className="text-xs text-slate-500">Aprovação de emissão nacional e contestações econômicas.</p>
                </div>
              </a>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
