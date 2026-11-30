import { formatDracmas } from '../../utils/dracmas';
import { useState, type FormEvent } from 'react';
import { Gavel, X, Loader2 } from 'lucide-react';
import { Dialog, DialogContent } from '../ui/dialog';
import { openEconomicDispute, extractPotCountryCode } from '../../services/economicDisputeService';
import type { LedgerEntry } from '../../types/ledger';

interface RaisedBy {
  uid: string;
  name: string;
  countryCode: string;
}

interface EconomicDisputeModalProps {
  targetEntry: LedgerEntry | null;
  raisedBy: RaisedBy;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function EconomicDisputeModal({ targetEntry, raisedBy, onClose, onSuccess }: EconomicDisputeModalProps) {
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!targetEntry) return null;

  const targetCountryCode = extractPotCountryCode(targetEntry);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!reason.trim()) {
      setError('Explique por que esta emissão está sendo contestada.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await openEconomicDispute(targetEntry, raisedBy, reason.trim());
      setReason('');
      onSuccess?.();
      onClose();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Não foi possível abrir a disputa.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={Boolean(targetEntry)} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="flex items-center gap-4 mb-6 pr-8">
          <div className="p-3 rounded-xl bg-rose-500/10">
            <Gavel className="w-8 h-8 text-rose-400" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-rose-500">Direito de Contestação</span>
            <h2 className="text-xl font-bold text-white leading-tight">Abrir Disputa Econômica</h2>
          </div>
        </div>

        <div className="p-4 bg-white/5 rounded-xl border border-white/5 mb-4 text-sm">
          <p className="text-slate-300">
            Contra a emissão de <span className="font-bold text-white">{targetCountryCode}</span> -{' '}
            <span className="font-dracma text-emerald-400">{formatDracmas(targetEntry.amount)}</span>
          </p>
          <p className="text-xs text-slate-500 mt-1 italic">"{targetEntry.reason}"</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">
              Por que esta emissão arrisca inflação ou falta de lastro?
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={isSubmitting}
              className="w-full bg-black/50 border border-white/10 focus:border-rose-500/50 rounded-lg text-sm text-white p-3 outline-none transition-all min-h-[100px] disabled:opacity-50"
              placeholder="Explique o risco econômico observado..."
            />
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <p className="text-[11px] text-slate-500 font-mono">
            Encaminha ao plenário do Dominatium - decisão ordinária, maioria simples do peso votante.
            O país-alvo não vota nesta matéria.
          </p>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-rose-600 hover:bg-rose-500 disabled:opacity-50 p-3 rounded-lg font-bold uppercase tracking-widest text-white transition-colors flex items-center justify-center gap-2"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Abrir Disputa Econômica'}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
