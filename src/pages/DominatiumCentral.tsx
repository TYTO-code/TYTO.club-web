import { useEffect, useState } from 'react';
import { Ban, Bell, ClipboardCheck, Inbox, Landmark, Megaphone, MessageCircle, Scale, ShieldOff, UserCog } from 'lucide-react';
import PanelSections from '../components/PanelSections';
import PendingVotesInbox from '../components/council/PendingVotesInbox';
import { usePendingVotes } from '../hooks/usePendingVotes';
import Navbars from '../components/navbars.tsx';
import CommunityEventPanel from '../components/CommunityEventPanel';
import MandateHeader from '../components/dominatium/MandateHeader';
import AppointmentsPanel from '../components/dominatium/AppointmentsPanel';
import MemberRemovalRequestPanel from '../components/dominatium/MemberRemovalRequestPanel';
import MintApprovalQueue from '../components/dominatium/MintApprovalQueue';
import LoanApprovalQueue from '../components/dominatium/LoanApprovalQueue';
import OfficePrizeCard from '../components/office-prize/OfficePrizeCard';
import RexMilestonesQueue from '../components/milestones/RexMilestonesQueue';
import GlobalMintFeed from '../components/dominatium/GlobalMintFeed';
import InstitutionalAlerts from '../components/dominatium/InstitutionalAlerts';
import DominatiumCasesPanel from '../components/dominatium/DominatiumCasesPanel';
import DiscordInvitePanel from '../components/dominatium/DiscordInvitePanel';
import SalesAssistantSwitch from '../components/dominatium/SalesAssistantSwitch';
import LedgerEntryDetailModal from '../components/modals/LedgerEntryDetailModal';
import EconomicDisputeModal from '../components/modals/EconomicDisputeModal';
import { useMyDominatiumWeight } from '../hooks/useCountryDominatiumWeights';
import { useNationalPots } from '../hooks/useNationalPots';
import { useLedgerEntries } from '../hooks/useLedgerEntries';
import { checkAndNotifyScarcity } from '../services/scarcityAlertService';
import type { LedgerEntry } from '../types/ledger';

interface DominatiumCentralProps {
  userData: { uid?: string; id?: string; name?: string; countryCode?: string; dominatium?: boolean };
}

export default function DominatiumCentral({ userData }: DominatiumCentralProps) {
  const uid = userData?.uid || userData?.id;
  const countryCode = userData?.countryCode;
  // Só Rex em exercício — a página nunca teve esse controle (só o botão do Navbar ficava
  // escondido), mesmo classe de bug já corrigida no Tribuno/Conselheiro por pedido explícito.
  const hasAccess = userData?.dominatium === true;

  const pending = usePendingVotes(hasAccess);
  const pendingCount = pending.data?.rex.length ?? 0;
  const weight = useMyDominatiumWeight(countryCode);
  const { pots } = useNationalPots();
  const { supply } = useLedgerEntries();
  const pot = pots.find((p) => p.countryCode === countryCode) ?? null;

  const [auditTransactionId, setAuditTransactionId] = useState<string | null>(null);
  const [disputeTarget, setDisputeTarget] = useState<LedgerEntry | null>(null);

  useEffect(() => {
    void checkAndNotifyScarcity(supply.totalIssued, supply.cap).catch((error) => {
      console.error('Erro ao verificar alerta de escassez:', error);
    });
  }, [supply.totalIssued, supply.cap]);

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-violet-500/30">
      <div className="bg-grid-fade" />

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <p className="hud-label text-violet-400 mb-3">Autoridade Máxima - Carta Institucional, Art. II</p>
        <div className="flex items-center gap-4 mb-3">
          <Landmark className="w-9 h-9 sm:w-10 sm:h-10 text-violet-400 shrink-0" />
          <h1
            className="glitch-text text-3xl sm:text-5xl font-black uppercase tracking-tight text-white leading-none"
            data-text="Central do Rex - Dominatium"
          >
            Central do Rex - Dominatium
          </h1>
        </div>
        <div className="holo-divider mb-5" />
        <p className="text-sm text-slate-500 mb-8">
          Fluxo de aprovação de recursos e exercício do direito de contestação (Carta Institucional, Art. II).
        </p>

        {!hasAccess ? (
          <div className="hud-panel-violet p-8 flex flex-col items-center text-center gap-3">
            <ShieldOff className="w-8 h-8 text-slate-500" />
            <p className="text-sm text-slate-400 max-w-md">
              Esta central é restrita ao Rex em exercício de um país. Você não ocupa essa cadeira no
              momento.
            </p>
          </div>
        ) : (
          <PanelSections
            accent="violet"
            label="Seções da Central do Rex"
            sections={[
              {
                id: 'pendencias',
                label: pendingCount > 0 ? `Pendências (${pendingCount})` : 'Pendências',
                icon: Inbox,
                content: (
                  <PendingVotesInbox
                    role="rex"
                    data={pending.data}
                    loading={pending.loading}
                    error={pending.error}
                    onRefresh={pending.refresh}
                  />
                ),
              },
              {
                id: 'mandato',
                label: 'Mandato',
                icon: Landmark,
                content: (
                  <>
                    <MandateHeader countryCode={countryCode} weight={weight} pot={pot} />
                    <OfficePrizeCard countryCode={countryCode} />
                  </>
                ),
              },
              {
                id: 'aprovacoes',
                label: 'Aprovações',
                icon: ClipboardCheck,
                content: (
                  <>
                    <MintApprovalQueue
                      countryCode={countryCode}
                      representativeUid={uid}
                      pot={pot}
                      onAuditLedger={setAuditTransactionId}
                    />
                    <LoanApprovalQueue countryCode={countryCode} representativeUid={uid} onAuditLedger={setAuditTransactionId} />
                    {countryCode && <RexMilestonesQueue countryCode={countryCode} />}
                  </>
                ),
              },
              {
                id: 'alertas',
                label: 'Alertas',
                icon: Bell,
                content: (
                  <>
                    <InstitutionalAlerts countryCode={countryCode} representativeUid={uid} supply={supply} />
                    <GlobalMintFeed
                      myCountryCode={countryCode}
                      onOpenDispute={setDisputeTarget}
                      onAuditLedger={setAuditTransactionId}
                    />
                  </>
                ),
              },
              {
                id: 'nomeacoes',
                label: 'Nomeações',
                icon: UserCog,
                content: countryCode && uid ? <AppointmentsPanel countryCode={countryCode} currentUid={uid} currentName={userData?.name ?? 'Rex'} /> : null,
              },
              {
                id: 'remocao',
                label: 'Remoção de Conta',
                icon: Ban,
                content:
                  countryCode && uid ? (
                    <MemberRemovalRequestPanel countryCode={countryCode} currentUid={uid} currentName={userData?.name ?? 'Rex'} />
                  ) : null,
              },
              {
                id: 'contestacoes',
                label: 'Contestações',
                icon: Scale,
                content: <DominatiumCasesPanel currentUid={uid} currentName={userData?.name} countryCode={countryCode} />,
              },
              {
                id: 'eventos',
                label: 'Eventos',
                icon: Megaphone,
                content: uid ? <CommunityEventPanel scope="global" currentUid={uid} currentName={userData?.name ?? 'Rex'} /> : null,
              },
              {
                id: 'comunidade',
                label: 'Comunidade',
                icon: MessageCircle,
                content: (
                  <>
                    <DiscordInvitePanel currentUid={uid} />
                    <SalesAssistantSwitch />
                  </>
                ),
              },
            ]}
          />
        )}
      </main>

      <LedgerEntryDetailModal transactionId={auditTransactionId} onClose={() => setAuditTransactionId(null)} />
      <EconomicDisputeModal
        targetEntry={disputeTarget}
        raisedBy={{ uid: uid ?? '', name: userData?.name ?? 'Representante', countryCode: countryCode ?? '' }}
        onClose={() => setDisputeTarget(null)}
      />
    </div>
  );
}
