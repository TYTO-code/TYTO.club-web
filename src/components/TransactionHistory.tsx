import { ArrowDownLeft, ArrowUpRight, Gift, Receipt, RotateCcw, ShoppingBag, Swords, Target } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { EconomyTransaction } from '../services/economyService';
import { usePagination } from '../hooks/usePagination';
import { describeTransaction, groupTransactionsByDay, transactionAmountLabel, transactionTime, type TransactionIconKind } from '../utils/dracmas';
import PaginationControls from './PaginationControls';

const PAGE_SIZE = 8;

interface TransactionHistoryProps {
  transactions: EconomyTransaction[];
  currentUserId: string;
  loading?: boolean;
}

const ICONS: Record<TransactionIconKind, LucideIcon> = {
  transfer: ArrowUpRight,
  fee: Receipt,
  purchase: ShoppingBag,
  reward: Gift,
  reversal: RotateCcw,
  pool: Target,
  duel: Swords,
};

function timeLabel(transaction: EconomyTransaction): string {
  const time = transactionTime(transaction);
  return time ? new Date(time).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
}

/** Extrato: agrupado por dia, ícone e rótulo por tipo, valor com sinal e cor (entrada/saída). */
export default function TransactionHistory({ transactions, currentUserId, loading = false }: TransactionHistoryProps) {
  const sorted = [...transactions].sort((a, b) => transactionTime(b) - transactionTime(a));
  const { page, totalPages, pageItems, goNext, goPrev } = usePagination(sorted, PAGE_SIZE);

  if (loading) {
    return (
      <ul aria-busy="true" aria-label="Carregando extrato" className="space-y-2">
        {[0, 1, 2].map((index) => (
          <li key={index} className="h-12 rounded-lg bg-white/[0.04] animate-pulse motion-reduce:animate-none" />
        ))}
      </ul>
    );
  }

  if (sorted.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-white/10 px-4 py-8 text-center">
        <p className="text-sm font-bold text-slate-300">Nenhuma movimentação ainda</p>
        <p className="mt-1 text-xs text-slate-500">Recompensas, envios e compras aparecem aqui.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-0 flex-1">
      <div className="space-y-4 overflow-y-auto flex-1 min-h-0 pr-1 -mr-1">
      {groupTransactionsByDay(pageItems).map((group) => (
        <section key={group.label} aria-label={group.label}>
          <h5 className="mb-1.5 text-[10px] font-black uppercase tracking-widest text-slate-500">{group.label}</h5>
          <ul className="space-y-1.5">
            {group.items.map((transaction) => {
              const view = describeTransaction(transaction, currentUserId);
              const incoming = view.direction === 'in';
              const Icon = view.icon === 'transfer' ? (incoming ? ArrowDownLeft : ArrowUpRight) : ICONS[view.icon];
              const when = timeLabel(transaction);

              return (
                <li key={transaction.id} className="flex items-center gap-3 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2">
                  <span
                    aria-hidden="true"
                    className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center ${
                      incoming ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-100">{view.label}</p>
                    {(view.detail || when) && (
                      <p className="truncate text-[11px] text-slate-500">{[view.detail, when].filter(Boolean).join(' · ')}</p>
                    )}
                  </div>
                  <span
                    className={`shrink-0 font-dracma text-sm font-bold tabular-nums ${incoming ? 'text-emerald-400' : 'text-rose-400'}`}
                    aria-label={`${incoming ? 'Entrada' : 'Saída'} de ${transaction.amount} dracmas`}
                  >
                    {transactionAmountLabel(transaction, currentUserId)}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      </div>
      {/* Fora da área rolável: a navegação fica sempre visível no rodapé do card. */}
      <div className="shrink-0">
        <PaginationControls page={page} totalPages={totalPages} onPrev={goPrev} onNext={goNext} />
      </div>
    </div>
  );
}
