import { X, ScrollText } from 'lucide-react';
import { Dialog, DialogContent } from '../ui/dialog';

export interface BreakdownRow {
  label: string;
  value: string;
  onAuditLedger?: () => void;
}

interface BreakdownModalProps {
  title: string;
  subtitle?: string;
  rows: BreakdownRow[];
  onClose: () => void;
}

/**
 * "Auditoria em um clique" pra números agregados (composição, concentração,
 * etc.) que não são uma única entrada do Ledger — lista as linhas brutas por
 * trás do número. Quando uma linha tem `onAuditLedger`, também dá pra abrir
 * o registro imutável correspondente (`LedgerEntryDetailModal`).
 */
export default function BreakdownModal({ title, subtitle, rows, onClose }: BreakdownModalProps) {
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="mb-5 pr-8">
          <span className="text-[10px] font-black uppercase tracking-widest text-violet-500">Detalhamento</span>
          <h2 className="text-xl font-bold text-white leading-tight">{title}</h2>
          {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
        </div>

        {rows.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-8">Nenhum item encontrado.</p>
        ) : (
          <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
            {rows.map((row, index) => (
              <div
                key={`${row.label}-${index}`}
                className="flex items-center justify-between gap-3 p-3 bg-black/30 border border-white/5 rounded-lg"
              >
                <p className="text-sm text-slate-200 truncate">{row.label}</p>
                <div className="flex items-center gap-2 shrink-0">
                  <p className="font-mono text-sm font-bold text-white">{row.value}</p>
                  {row.onAuditLedger && (
                    <button
                      type="button"
                      onClick={row.onAuditLedger}
                      title="Ver no Ledger"
                      className="p-1.5 rounded-md text-slate-400 hover:text-violet-300 hover:bg-violet-500/10 transition-colors"
                    >
                      <ScrollText className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
