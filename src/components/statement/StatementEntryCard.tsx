import { formatDracmas } from '../../utils/dracmas';
import { Award, ArrowLeftRight, Receipt, Flame, Sparkles, RotateCcw, SearchCheck, Landmark } from 'lucide-react';
import type { StatementEntry, StatementVisualType } from '../../types/statement';

const TYPE_ICONS: Record<StatementVisualType, typeof Award> = {
  REWARD: Award,
  TRANSFER: ArrowLeftRight,
  TAX: Receipt,
  BURN: Flame,
  MINT: Sparkles,
  REFUND: RotateCcw,
  GRANT: Landmark,
};

const TYPE_STYLES: Record<StatementVisualType, string> = {
  REWARD: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  TRANSFER: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
  TAX: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  BURN: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
  MINT: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
  REFUND: 'text-slate-300 bg-slate-500/10 border-slate-500/20',
  GRANT: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
};

const CATEGORY_LABELS = {
  receita: 'Receita',
  despesa: 'Despesa',
  investimento: 'Investimento',
} as const;

function formatDateTime(date: Date | null): string {
  if (!date) return 'Data indisponível';
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface StatementEntryCardProps {
  entry: StatementEntry;
  onAudit?: (entry: StatementEntry) => void;
}

export default function StatementEntryCard({ entry, onAudit }: StatementEntryCardProps) {
  const Icon = TYPE_ICONS[entry.visualType];
  const isPositive = entry.signedAmount >= 0;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-4 cmd-card">
      <div className={`shrink-0 w-10 h-10 rounded-lg border flex items-center justify-center ${TYPE_STYLES[entry.visualType]}`}>
        <Icon className="w-5 h-5" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <span className="text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 rounded border border-white/10 text-slate-400 bg-black/30">
            {CATEGORY_LABELS[entry.category]}
          </span>
          <span className="text-[9px] font-mono uppercase tracking-wider text-slate-600">{entry.visualType}</span>
        </div>
        <p className="text-sm text-slate-100 font-medium leading-snug">{entry.reason}</p>
        <p className="text-[11px] text-slate-500 font-mono mt-1">
          {entry.authority} · {formatDateTime(entry.date)}
        </p>
      </div>

      <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 shrink-0">
        <span className={`text-lg font-black font-dracma ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
          {isPositive ? '+' : ''}
          {formatDracmas(entry.signedAmount)}
        </span>
        {entry.auditLink && onAudit && (
          <button
            type="button"
            onClick={() => onAudit(entry)}
            className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-violet-300 bg-violet-500/10 border border-violet-500/20 hover:bg-violet-500/20 px-2.5 py-1.5 rounded-lg transition-colors"
          >
            <SearchCheck className="w-3.5 h-3.5" />
            Auditar
          </button>
        )}
      </div>
    </div>
  );
}
