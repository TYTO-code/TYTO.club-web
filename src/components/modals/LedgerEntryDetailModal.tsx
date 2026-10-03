import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { ScrollText, X, Loader2, Lock } from 'lucide-react';
import { Dialog, DialogContent } from '../ui/dialog';
import { db } from '../../services/firebase';
import { SYSTEM_BURN, SYSTEM_MINT, type LedgerEntry } from '../../types/ledger';

function formatDateTime(raw: unknown): string {
  if (raw && typeof raw === 'object' && 'toDate' in raw && typeof (raw as { toDate: unknown }).toDate === 'function') {
    return (raw as { toDate: () => Date }).toDate().toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return 'Data indisponível';
}

function formatParty(id: string): string {
  if (id === SYSTEM_MINT) return 'Emissão (MINT)';
  if (id === SYSTEM_BURN) return 'Destruição (BURN)';
  if (id.startsWith('POT:')) return `Pote · ${id.slice(4)}`;
  if (id.startsWith('MISSION:')) return `Missão (solicitação ${id.slice(8)})`;
  return id;
}

interface LedgerEntryDetailModalProps {
  transactionId: string | null;
  onClose: () => void;
}

/**
 * "Toda decisão relevante é registrada e pode ser contestada" — o link de
 * rastreabilidade que qualquer notificação de aprovação/emissão carrega, lendo
 * `ledger/{transactionId}` ao vivo (leitura aberta a qualquer autenticado).
 */
export default function LedgerEntryDetailModal({ transactionId, onClose }: LedgerEntryDetailModalProps) {
  const [entry, setEntry] = useState<LedgerEntry | null>(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!transactionId) {
      setEntry(null);
      setNotFound(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    getDoc(doc(db, 'ledger', transactionId))
      .then((snap) => {
        if (cancelled) return;
        if (snap.exists()) {
          setEntry({ id: snap.id, ...(snap.data() as Omit<LedgerEntry, 'id'>) });
        } else {
          setNotFound(true);
        }
      })
      .catch((error) => {
        console.error('Erro ao carregar entrada do Ledger:', error);
        if (!cancelled) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [transactionId]);

  if (!transactionId) return null;

  return (
    <Dialog open={Boolean(transactionId)} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar registro do Ledger"
          className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="flex items-center gap-4 mb-6 pr-8">
          <div className="p-3 rounded-xl bg-violet-500/10">
            <ScrollText className="w-8 h-8 text-violet-400" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-violet-500">Bloco do Ledger</span>
            <h2 className="text-xl font-bold text-white leading-tight font-mono">{transactionId}</h2>
          </div>
        </div>

        {loading ? (
          <div className="py-12 flex items-center justify-center text-slate-500 font-mono gap-2 text-xs uppercase tracking-widest">
            <Loader2 className="w-4 h-4 animate-spin" /> Carregando...
          </div>
        ) : notFound || !entry ? (
          <p className="text-sm text-slate-400 py-8 text-center">Não foi possível carregar este registro.</p>
        ) : (
          <div className="space-y-4">
            <div className="p-4 bg-white/5 rounded-xl border border-white/5">
              <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Justificativa</p>
              <p className="text-sm text-slate-200 leading-relaxed">{entry.reason}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 bg-black/30 rounded-lg border border-white/5">
                <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Tipo</p>
                <p className="font-bold text-slate-100">{entry.type}</p>
              </div>
              <div className="p-3 bg-black/30 rounded-lg border border-white/5">
                <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Valor</p>
                <p className="font-bold text-emerald-400 font-mono">{entry.amount.toLocaleString('pt-BR')} Ð</p>
              </div>
              <div className="p-3 bg-black/30 rounded-lg border border-white/5">
                <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Origem</p>
                <p className="font-mono text-slate-300 text-xs">{formatParty(entry.origin)}</p>
              </div>
              <div className="p-3 bg-black/30 rounded-lg border border-white/5">
                <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Destino</p>
                <p className="font-mono text-slate-300 text-xs">{formatParty(entry.destination)}</p>
              </div>
              <div className="p-3 bg-black/30 rounded-lg border border-white/5">
                <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Autorizado por</p>
                <p className="font-mono text-slate-300 text-xs">{entry.authorizedBy.slice(0, 12)}…</p>
              </div>
              <div className="p-3 bg-black/30 rounded-lg border border-white/5">
                <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Registrado em</p>
                <p className="font-mono text-slate-300 text-xs">{formatDateTime(entry.timestamp)}</p>
              </div>
            </div>
            <p className="flex items-center gap-2 text-[11px] text-slate-500 font-mono pt-1">
              <Lock className="w-3.5 h-3.5" />
              Registro imutável - sequência #{entry.sequence}.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
