import type { StatementCategory } from '../../types/statement';

export type StatementFilterValue = 'todas' | StatementCategory;

const FILTERS: { value: StatementFilterValue; label: string }[] = [
  { value: 'todas', label: 'Todas' },
  { value: 'receita', label: 'Receitas' },
  { value: 'despesa', label: 'Despesas' },
  { value: 'investimento', label: 'Investimentos' },
];

interface StatementFiltersProps {
  value: StatementFilterValue;
  onChange: (value: StatementFilterValue) => void;
  counts: Record<StatementFilterValue, number>;
}

export default function StatementFilters({ value, onChange, counts }: StatementFiltersProps) {
  return (
    <div className="flex gap-1 bg-black/30 p-1 rounded-lg border border-white/10 w-full sm:w-auto overflow-x-auto">
      {FILTERS.map((filter) => (
        <button
          key={filter.value}
          type="button"
          onClick={() => onChange(filter.value)}
          className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
            value === filter.value
              ? 'bg-violet-500/20 text-violet-300 border border-violet-500/30'
              : 'text-slate-400 hover:text-slate-200 border border-transparent'
          }`}
        >
          {filter.label}
          <span className="text-[10px] font-mono text-slate-500">{counts[filter.value] ?? 0}</span>
        </button>
      ))}
    </div>
  );
}
