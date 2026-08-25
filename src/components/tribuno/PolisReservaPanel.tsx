import { useState } from 'react';
import { Banknote, Loader2 } from 'lucide-react';
import { useReservaDinheiroReal } from '../../hooks/useReservaDinheiroReal';
import { formatReais, parseReaisToCents, registerReservaComprovante, requestReserva } from '../../services/reservaDinheiroRealService';
import { useAlertModal } from '../AlertModalProvider';

interface PolisReservaPanelProps {
  polisId: string;
  polisName: string;
  countryCode: string;
  currentUid: string;
  currentName: string;
}

const STATUS_LABEL: Record<string, string> = { pending_approval: 'Pendente', approved: 'Aprovado', denied: 'Negado' };

/** Pedido à Reserva de Dinheiro Real do reino, pra atividade de integração que exija dinheiro real (`docs/ADMINISTRACAO_POLIS.md` Art. 8º §3º). */
export default function PolisReservaPanel({ polisId, polisName, countryCode, currentUid, currentName }: PolisReservaPanelProps) {
  const { showAlert } = useAlertModal();
  const { requests, loading } = useReservaDinheiroReal(countryCode);
  const myRequests = requests.filter((r) => r.polisId === polisId);

  const [amount, setAmount] = useState('');
  const [justification, setJustification] = useState('');
  const [comprovanteDrafts, setComprovanteDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const cents = parseReaisToCents(amount);
    if (!Number.isInteger(cents) || cents <= 0 || !justification.trim()) {
      showAlert('Informe um valor válido em reais e a justificativa.', { type: 'warning' });
      return;
    }
    setBusy(true);
    try {
      await requestReserva({ countryCode, polisId, polisName, requestedByUid: currentUid, requestedByName: currentName, amountCents: cents, justification });
      setAmount('');
      setJustification('');
      showAlert('Pedido enviado ao Conselho.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível enviar o pedido.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <Banknote className="w-4 h-4 text-emerald-400" />
        Reserva de Dinheiro Real (Art. 8º §3º)
      </h3>
      <p className="text-xs text-slate-500 mb-4">
        Pra atividade de integração que exija dinheiro real - confraternização, evento presencial -
        nunca sai do orçamento em Dracmas da Polis, sempre via pedido ao Conselho.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 mb-5">
        <input type="text" placeholder="Valor (R$)" value={amount} onChange={(e) => setAmount(e.target.value)} disabled={busy} className="sm:w-40 bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-white h-11 px-3 outline-none disabled:opacity-50" />
        <input type="text" placeholder="Justificativa" value={justification} onChange={(e) => setJustification(e.target.value)} disabled={busy} className="flex-1 bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-white h-11 px-3 outline-none disabled:opacity-50" />
        <button type="submit" disabled={busy} className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-5 h-11 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center justify-center gap-2">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Solicitar'}
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-slate-500 font-mono">Carregando...</p>
      ) : myRequests.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono">Nenhum pedido ainda.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {myRequests.map((r) => (
            <div key={r.id} className="bg-black/20 border border-white/5 rounded-lg p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-slate-200">{formatReais(r.amountCents)} - {r.justification}</p>
                <span className="text-[10px] uppercase tracking-widest font-bold text-slate-400 shrink-0">{STATUS_LABEL[r.status]}</span>
              </div>
              {r.status === 'approved' && !r.comprovante && (
                <div className="flex gap-2 mt-2">
                  <input
                    type="text"
                    placeholder="Comprovante (link ou descrição do gasto)"
                    value={comprovanteDrafts[r.id] ?? ''}
                    onChange={(e) => setComprovanteDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))}
                    className="flex-1 bg-black/50 border border-white/10 rounded-lg text-xs text-white h-8 px-2 outline-none"
                  />
                  <button
                    onClick={() => registerReservaComprovante(r.id, comprovanteDrafts[r.id] ?? '').then(() => showAlert('Comprovante registrado.', { type: 'success' }))}
                    className="bg-emerald-600 hover:bg-emerald-500 px-3 h-8 rounded-lg text-[10px] font-bold uppercase text-white"
                  >
                    Registrar
                  </button>
                </div>
              )}
              {r.comprovante && <p className="text-xs text-slate-500 mt-1">Comprovante: {r.comprovante}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
