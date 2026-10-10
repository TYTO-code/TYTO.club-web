import { formatDracmas } from '../../utils/dracmas';
import { useMemo, useState } from 'react';
import { useLedgerEntries } from '../../hooks/useLedgerEntries';
import { useNationalPots } from '../../hooks/useNationalPots';
import { useCountryMemberCounts } from '../../hooks/useCountryMemberCounts';
import { useMonetaryComposition } from '../../hooks/useMonetaryComposition';
import { useLedgerWindow } from '../../hooks/useLedgerWindow';
import { useEconomicHistory } from '../../hooks/useEconomicHistory';
import { useApprovedNationalMintRequests } from '../../hooks/useApprovedNationalMintRequests';
import {
  calculateConcentration,
  calculateHeadroom,
  calculateTEI,
  calculateTerritorialBalance,
  calculateVelocity,
} from '../../utils/economicIndex';
import { detectExcessiveEmission, detectLiquidityDeficit, type MonetaryAlert } from '../../utils/monetaryAlerts';
import SupplyHeadroomPanel from './SupplyHeadroomPanel';
import EconomicHealthPanel from './EconomicHealthPanel';
import TerritorialLiquidityPanel from './TerritorialLiquidityPanel';
import CriticalAlertsCenter from './CriticalAlertsCenter';
import ProjectInvestmentPanel from './ProjectInvestmentPanel';
import LedgerEntryDetailModal from '../modals/LedgerEntryDetailModal';

const EMISSION_WINDOW_DAYS = 30;

function decidedAtWithinWindow(decidedAt: unknown, cutoff: Date): boolean {
  if (decidedAt && typeof decidedAt === 'object' && 'toDate' in decidedAt && typeof (decidedAt as { toDate: unknown }).toDate === 'function') {
    return (decidedAt as { toDate: () => Date }).toDate() >= cutoff;
  }
  return false;
}

export default function CMTVisibilityDashboard() {
  const [auditTransactionId, setAuditTransactionId] = useState<string | null>(null);
  // Lazy initializer: única forma sancionada de fazer algo impuro (ler o
  // relógio) sem violar a regra de pureza de render — roda uma vez, não a
  // cada render, então o resto do cálculo de alertas pode ficar em useMemo.
  const [emissionWindowCutoff] = useState(() => new Date(Date.now() - EMISSION_WINDOW_DAYS * 24 * 60 * 60 * 1000));

  const { supply } = useLedgerEntries();
  const { pots } = useNationalPots();
  const { counts: memberCounts } = useCountryMemberCounts();
  const { composition, holders, burnEntries } = useMonetaryComposition(pots);
  const { volume: ledgerVolume } = useLedgerWindow(EMISSION_WINDOW_DAYS);
  const { history, hasBackendSupport } = useEconomicHistory();
  const { requests: approvedRequests } = useApprovedNationalMintRequests();

  const concentration = useMemo(() => calculateConcentration(holders), [holders]);
  const territorialBalance = useMemo(() => calculateTerritorialBalance(pots, memberCounts), [pots, memberCounts]);
  const velocity = useMemo(
    () => calculateVelocity(ledgerVolume, composition.circulating),
    [ledgerVolume, composition.circulating]
  );
  const tei = useMemo(
    () =>
      calculateTEI({
        totalIssued: supply.totalIssued,
        cap: supply.cap,
        concentrationTop1PctShare: concentration.top1PctShare,
        territorialBalance,
        velocity,
      }),
    [supply.totalIssued, supply.cap, concentration.top1PctShare, territorialBalance, velocity]
  );

  const headroom = calculateHeadroom(supply.totalIssued, supply.cap);
  const totalApprovedInvestment = useMemo(
    () => approvedRequests.reduce((sum, request) => sum + request.rewardDracmas, 0),
    [approvedRequests]
  );
  const activeMemberCount = useMemo(() => Object.values(memberCounts).reduce((sum, n) => sum + n, 0), [memberCounts]);

  const alerts = useMemo<MonetaryAlert[]>(() => {
    const list: MonetaryAlert[] = [];
    const supplyRatio = supply.cap > 0 ? supply.totalIssued / supply.cap : 0;

    if (supplyRatio >= 0.9) {
      list.push({
        id: 'scarcity',
        severity: 'critical',
        title: `Escassez - ${(supplyRatio * 100).toFixed(1)}% do teto monetário`,
        message: `Oferta global: ${supply.totalIssued.toLocaleString('pt-BR')} / ${formatDracmas(supply.cap)}.`,
      });
    }

    const recentApproved = approvedRequests.filter((request) =>
      decidedAtWithinWindow(request.decidedAt, emissionWindowCutoff)
    );
    const excessiveEmission = detectExcessiveEmission({
      approvedAmountsInWindow: recentApproved.map((request) => request.rewardDracmas),
      windowDays: EMISSION_WINDOW_DAYS,
      headroom,
    });
    if (excessiveEmission) list.push(excessiveEmission);

    const liquidityDeficit = detectLiquidityDeficit({
      circulating: composition.circulating,
      activeMemberCount,
    });
    if (liquidityDeficit) list.push(liquidityDeficit);

    return list;
  }, [supply, headroom, approvedRequests, composition.circulating, activeMemberCount, emissionWindowCutoff]);

  return (
    <div className="flex flex-col gap-6">
      <SupplyHeadroomPanel
        supply={supply}
        composition={composition}
        holders={holders}
        pots={pots}
        burnEntries={burnEntries}
        onAuditLedger={setAuditTransactionId}
      />

      <EconomicHealthPanel velocity={velocity} tei={tei} concentration={concentration} history={history} hasBackendSupport={hasBackendSupport} />

      <TerritorialLiquidityPanel pots={pots} memberCounts={memberCounts} />

      <CriticalAlertsCenter alerts={alerts} />

      <ProjectInvestmentPanel totalApprovedNationalInvestment={totalApprovedInvestment} />

      <LedgerEntryDetailModal transactionId={auditTransactionId} onClose={() => setAuditTransactionId(null)} />
    </div>
  );
}
