import { useMemo, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { ScrollText, Lock, Loader2 } from 'lucide-react';
import { db } from '../services/firebase';
import { useMemberStatement } from '../hooks/useMemberStatement';
import { usePagination } from '../hooks/usePagination';
import StatementEntryCard from './statement/StatementEntryCard';
import StatementFilters, { type StatementFilterValue } from './statement/StatementFilters';
import BalanceEvolutionChart from './statement/BalanceEvolutionChart';
import SuspensionRiskBanner from './statement/SuspensionRiskBanner';
import PaginationControls from './PaginationControls';
import DisputeDetailModal from './modals/DisputeDetailModal';
import MissionDetailModal, { type MissionDetailModalMission } from './MissionDetailModal';
import type { StatementEntry } from '../types/statement';

const STATEMENT_PAGE_SIZE = 10;

interface StatementPanelProps {
  uid?: string;
  dracmas: number;
  suspended?: boolean;
}

export default function StatementPanel({ uid, dracmas, suspended }: StatementPanelProps) {
  const { entries, balanceHistory, loading, error } = useMemberStatement(uid, dracmas);
  const [filter, setFilter] = useState<StatementFilterValue>('todas');
  const [selectedDisputeId, setSelectedDisputeId] = useState<string | null>(null);
  const [selectedMission, setSelectedMission] = useState<{ mission: MissionDetailModalMission; completed: boolean } | null>(null);
  const [auditingMissionId, setAuditingMissionId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const base: Record<StatementFilterValue, number> = { todas: entries.length, receita: 0, despesa: 0, investimento: 0 };
    entries.forEach((entry) => {
      base[entry.category] += 1;
    });
    return base;
  }, [entries]);

  const filteredEntries = useMemo(
    () => (filter === 'todas' ? entries : entries.filter((entry) => entry.category === filter)),
    [entries, filter]
  );
  const { page, totalPages, pageItems, goNext, goPrev, resetPage } = usePagination(filteredEntries, STATEMENT_PAGE_SIZE);

  const handleFilterChange = (value: StatementFilterValue) => {
    setFilter(value);
    resetPage();
  };

  const handleAudit = async (entry: StatementEntry) => {
    if (!entry.auditLink) return;

    if (entry.auditLink.kind === 'dispute') {
      setSelectedDisputeId(entry.auditLink.id);
      return;
    }

    // Auditoria de missão: tenta ler o documento ao vivo (mesmo caminho que
    // `Dashboard.tsx` já usa pras missões concluídas do próprio membro). Se
    // não der — regras, missão antiga, o que for — cai pro que a própria
    // transação já registrou, então o "auditar" nunca fica sem resposta.
    // `investimento` (reserva ao criar a missão) não é necessariamente uma
    // missão já concluída — só `receita` (recompensa) representa isso.
    const missionId = entry.auditLink.id;
    const fallback = entry.auditLink.fallback;
    const completed = entry.category === 'receita';

    setAuditingMissionId(missionId);
    try {
      const snap = await getDoc(doc(db, 'missions', missionId));
      if (snap.exists()) {
        setSelectedMission({ mission: { id: snap.id, ...(snap.data() as Omit<MissionDetailModalMission, 'id'>) }, completed });
      } else {
        setSelectedMission({ mission: { id: missionId, ...fallback }, completed });
      }
    } catch (auditError) {
      console.error('Não foi possível reler a missão ao vivo, usando o registro da transação:', auditError);
      setSelectedMission({ mission: { id: missionId, ...fallback }, completed });
    } finally {
      setAuditingMissionId(null);
    }
  };

  return (
    <div className="w-full pt-8 border-t border-white/5">
      <div className="flex items-center gap-2 mb-6">
        <ScrollText className="w-5 h-5 text-violet-400" />
        <h2 className="text-xl font-black uppercase tracking-tight text-white">Extrato Auditável</h2>
        <span className="bg-violet-500/10 text-violet-400 border border-violet-500/20 text-xs font-mono px-2 py-0.5 rounded-md">
          {entries.length}
        </span>
      </div>

      <div className="space-y-4 mb-6">
        <SuspensionRiskBanner dracmas={dracmas} suspended={suspended} />
        <div className="p-4 sm:p-6 rounded-xl bg-white/[0.03] border border-white/10">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400">Evolução Patrimonial</h3>
            <span className="text-[10px] font-mono text-slate-600">Reconstruída a partir do histórico</span>
          </div>
          <BalanceEvolutionChart points={balanceHistory} />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <StatementFilters value={filter} onChange={handleFilterChange} counts={counts} />
      </div>

      {loading ? (
        <div className="py-12 flex items-center justify-center text-slate-500 font-mono gap-2 text-xs uppercase tracking-widest">
          <Loader2 className="w-4 h-4 animate-spin text-violet-400" /> Carregando extrato...
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="p-12 rounded-xl bg-slate-900/20 border border-white/5 border-dashed text-center text-slate-500 font-mono text-xs uppercase tracking-wider">
          Nenhum lançamento nesta categoria ainda.
        </div>
      ) : (
        <div className="space-y-3">
          {pageItems.map((entry) => (
            <StatementEntryCard
              key={entry.id}
              entry={entry}
              onAudit={auditingMissionId === entry.auditLink?.id ? undefined : handleAudit}
            />
          ))}
          <PaginationControls page={page} totalPages={totalPages} onPrev={goPrev} onNext={goNext} />
        </div>
      )}

      {error && <p className="mt-3 text-xs text-rose-400">{error}</p>}

      <p className="mt-6 flex items-center gap-2 text-[11px] text-slate-500 font-mono">
        <Lock className="w-3.5 h-3.5" />
        Registros imutáveis — correções aparecem como novos lançamentos de estorno (REFUND), nunca
        como edição do histórico.
      </p>

      <DisputeDetailModal disputeId={selectedDisputeId} onClose={() => setSelectedDisputeId(null)} />
      <MissionDetailModal
        mission={selectedMission?.mission ?? null}
        onClose={() => setSelectedMission(null)}
        completed={selectedMission?.completed ?? false}
      />
    </div>
  );
}
