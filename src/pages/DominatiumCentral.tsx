import { useEffect, useState } from 'react';
import { Landmark } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import MandateHeader from '../components/dominatium/MandateHeader';
import MintApprovalQueue from '../components/dominatium/MintApprovalQueue';
import LoanApprovalQueue from '../components/dominatium/LoanApprovalQueue';
import GlobalMintFeed from '../components/dominatium/GlobalMintFeed';
import InstitutionalAlerts from '../components/dominatium/InstitutionalAlerts';
import DominatiumCasesPanel from '../components/dominatium/DominatiumCasesPanel';
import LedgerEntryDetailModal from '../components/modals/LedgerEntryDetailModal';
import EconomicDisputeModal from '../components/modals/EconomicDisputeModal';
import { useMyDominatiumWeight } from '../hooks/useCountryDominatiumWeights';
import { useNationalPots } from '../hooks/useNationalPots';
import { useLedgerEntries } from '../hooks/useLedgerEntries';
import { checkAndNotifyScarcity } from '../services/scarcityAlertService';
import type { LedgerEntry } from '../types/ledger';

interface DominatiumCentralProps {
  userData: { uid?: string; id?: string; name?: string; countryCode?: string };
}

export default function DominatiumCentral({ userData }: DominatiumCentralProps) {
  const uid = userData?.uid || userData?.id;
  const countryCode = userData?.countryCode;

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
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-violet-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20" />

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="flex items-center gap-3 mb-2">
          <Landmark className="w-7 h-7 text-violet-400" />
          <h1 className="glitch-text text-2xl sm:text-3xl font-black uppercase tracking-tight text-white" data-text="Central do Rex — Dominatium">
            Central do Rex — Dominatium
          </h1>
        </div>
        <p className="text-sm text-slate-500 mb-8">
          Fluxo de aprovação de recursos e exercício do direito de contestação (Carta Institucional, Art. II).
        </p>

        <MandateHeader countryCode={countryCode} weight={weight} pot={pot} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <MintApprovalQueue
            countryCode={countryCode}
            representativeUid={uid}
            pot={pot}
            onAuditLedger={setAuditTransactionId}
          />
          <InstitutionalAlerts countryCode={countryCode} representativeUid={uid} supply={supply} />
        </div>

        <div className="mb-6">
          <LoanApprovalQueue countryCode={countryCode} representativeUid={uid} onAuditLedger={setAuditTransactionId} />
        </div>

        <div className="mb-6">
          <DominatiumCasesPanel currentUid={uid} currentName={userData?.name} countryCode={countryCode} />
        </div>

        <GlobalMintFeed
          myCountryCode={countryCode}
          onOpenDispute={setDisputeTarget}
          onAuditLedger={setAuditTransactionId}
        />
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
