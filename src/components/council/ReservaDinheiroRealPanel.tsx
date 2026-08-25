import { useState } from 'react';
import { Banknote, Loader2 } from 'lucide-react';
import { useReservaDinheiroReal } from '../../hooks/useReservaDinheiroReal';
import { approveReservaRequest, denyReservaRequest, formatReais, parseReaisToCents, setReservaBalance } from '../../services/reservaDinheiroRealService';
import { useAlertModal } from '../AlertModalProvider';

interface ReservaDinheiroRealPanelProps {
  countryCode: string;
  currentUid: string;
}

/** Reserva de Dinheiro Real (`docs/ADMINISTRACAO_REINO.md` Art. 12º) — v1 só rastreio, sem repasse real. */
export default function ReservaDinheiroRealPanel({ countryCode, currentUid }: ReservaDinheiroRealPanelProps) {
  const { showAlert } = useAlertModal();
  const { reserva, requests, loading } = useReservaDinheiroReal(countryCode);
  const [newBalance, setNewBalance] = useState('');
  const [busy, setBusy] = useState(false);

  const pending = requests.filter((r) => r.status === 'pending_approval');

  async function handleSetBalance(event: React.FormEvent) {
    event.preventDefault();
    const cents = parseReaisToCents(newBalance);
    if (!Number.isInteger(cents) || cents < 0) {
      showAlert('Informe um valor válido em reais.', { type: 'warning' });
      return;
    }
    setBusy(true);
    try {
      await setReservaBalance(countryCode, cents, currentUid);
      setNewBalance('');
      showAlert('Saldo atualizado.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível atualizar.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <Banknote className="w-4 h-4 text-emerald-400" />
        Reserva de Dinheiro Real (Art. 12º)
      </h4>
      <p className="text-xs text-slate-500 mb-4">
        Moeda do mundo real, distinta do Pote Régio - v1 só rastreio (saldo ajustado manualmente,
        sem integração de pagamento); o repasse continua acontecendo fora do app.
      </p>

      <div className="bg-black/20 border border-white/5 rounded-lg p-4 mb-4">
        <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Saldo disponível</p>
        <p className="text-2xl font-black text-emerald-400 font-mono mb-3">{loading || !reserva ? '-' : formatReais(reserva.balanceCents)}</p>
        <form onSubmit={handleSetBalance} className="flex gap-2">
          <input type="text" placeholder="Novo saldo (R$)" value={newBalance} onChange={(e) => setNewBalance(e.target.value)} disabled={busy} className="flex-1 bg-black/50 border border-white/10 rounded-lg text-sm text-white h-9 px-3 outline-none disabled:opacity-50" />
          <button type="submit" disabled={busy} className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-4 h-9 rounded-lg font-bold uppercase tracking-widest text-white text-[10px]">Ajustar</button>
        </form>
      </div>

      {pending.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono">Nenhum pedido pendente.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {pending.map((r) => (
            <div key={r.id} className="bg-black/20 border border-white/5 rounded-lg p-3">
              <p className="text-sm text-slate-200">{r.polisName ?? 'Reino'} - {formatReais(r.amountCents)}</p>
              <p className="text-xs text-slate-500 italic mb-2">"{r.justification}"</p>
              <div className="flex gap-2">
                <button disabled={busy} onClick={() => approveReservaRequest(r.id, currentUid).then(() => showAlert('Aprovado.', { type: 'success' }))} className="flex-1 bg-emerald-600 hover:bg-emerald-500 py-1.5 rounded-lg text-[10px] font-bold uppercase text-white">Aprovar</button>
                <button disabled={busy} onClick={() => denyReservaRequest(r.id, currentUid, 'Negado pelo Conselho').then(() => showAlert('Negado.', { type: 'info' }))} className="flex-1 bg-black/40 border border-white/10 py-1.5 rounded-lg text-[10px] font-bold uppercase text-slate-300">Negar</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {busy && <Loader2 className="w-4 h-4 animate-spin text-slate-500 mt-3" />}
    </div>
  );
}
