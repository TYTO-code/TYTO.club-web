import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { Gavel, X, Loader2, ThumbsUp, ThumbsDown, Clock } from 'lucide-react';
import { Dialog, DialogContent } from '../ui/dialog';
import { db } from '../../services/firebase';
import type { Dispute } from '../../types/dispute';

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

const STATUS_LABELS: Record<Dispute['status'], string> = {
  pending: 'Em votação pelo Conselho',
  resolved_uphold: 'Aceita — conclusão revertida',
  resolved_dismiss: 'Rejeitada — conclusão mantida',
};

interface DisputeDetailModalProps {
  disputeId: string | null;
  onClose: () => void;
}

export default function DisputeDetailModal({ disputeId, onClose }: DisputeDetailModalProps) {
  const [dispute, setDispute] = useState<Dispute | null>(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!disputeId) {
      setDispute(null);
      setNotFound(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    getDoc(doc(db, 'disputes', disputeId))
      .then((snap) => {
        if (cancelled) return;
        if (snap.exists()) {
          setDispute({ id: snap.id, ...(snap.data() as Omit<Dispute, 'id'>) });
        } else {
          setNotFound(true);
        }
      })
      .catch((error) => {
        console.error('Erro ao carregar disputa:', error);
        if (!cancelled) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [disputeId]);

  if (!disputeId) return null;

  const upholdCount = dispute ? Object.values(dispute.votes ?? {}).filter((v) => v === 'uphold').length : 0;
  const dismissCount = dispute ? Object.values(dispute.votes ?? {}).filter((v) => v === 'dismiss').length : 0;

  return (
    <Dialog open={Boolean(disputeId)} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar detalhes da disputa"
          className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="flex items-center gap-4 mb-6 pr-8">
          <div className="p-3 rounded-xl bg-rose-500/10">
            <Gavel className="w-8 h-8 text-rose-400" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-rose-500">Contestação de missão</span>
            <h2 className="text-xl font-bold text-white leading-tight">
              {dispute?.missionTitle ?? (loading ? 'Carregando...' : 'Disputa')}
            </h2>
          </div>
        </div>

        {loading ? (
          <div className="py-12 flex items-center justify-center text-slate-500 font-mono gap-2 text-xs uppercase tracking-widest">
            <Loader2 className="w-4 h-4 animate-spin" /> Carregando...
          </div>
        ) : notFound || !dispute ? (
          <p className="text-sm text-slate-400 py-8 text-center">
            Não foi possível carregar os detalhes desta disputa.
          </p>
        ) : (
          <div className="space-y-4 mb-2">
            <div className="p-4 bg-white/5 rounded-xl border border-white/5">
              <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Motivo da contestação</p>
              <p className="text-sm text-slate-200 leading-relaxed">{dispute.reason}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-black/30 rounded-lg border border-white/5">
                <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Status</p>
                <p className="text-sm font-bold text-slate-100">{STATUS_LABELS[dispute.status]}</p>
              </div>
              <div className="p-3 bg-black/30 rounded-lg border border-white/5">
                <p className="text-[10px] text-slate-500 uppercase font-bold mb-1 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Resolvida em
                </p>
                <p className="text-sm font-bold text-slate-100">
                  {dispute.resolvedAt ? formatDateTime(dispute.resolvedAt) : 'Ainda em votação'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 bg-white/5 rounded-xl border border-white/5">
              <div className="flex items-center gap-1.5 text-rose-400 font-black">
                <ThumbsUp className="w-4 h-4" /> {upholdCount}
                <span className="text-[10px] font-normal text-slate-500 uppercase ml-1">Aceitar</span>
              </div>
              <div className="w-px h-6 bg-white/10" />
              <div className="flex items-center gap-1.5 text-emerald-400 font-black">
                <ThumbsDown className="w-4 h-4" /> {dismissCount}
                <span className="text-[10px] font-normal text-slate-500 uppercase ml-1">Rejeitar</span>
              </div>
              <span className="ml-auto text-[10px] text-slate-500 font-mono">
                {dispute.notifiedCouncilorUids?.length ?? 0} Conselheiro(s) notificado(s)
              </span>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
