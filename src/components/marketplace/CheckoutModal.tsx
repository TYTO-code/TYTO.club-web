import { useState } from 'react';
import { Landmark, Loader2, Lock, ScrollText, ShieldAlert, User, X } from 'lucide-react';
import { Dialog, DialogContent } from '../ui/dialog';
import { MARKETPLACE_FEE_PERCENT } from '../../constants/economy';
import type { MarketplaceBillingCadence } from '../../types/marketplace';
import type { NationalPot } from '../../types/nationalPot';

export interface CheckoutReceipt {
  transactionId: string;
  originName: string;
  destinationName: string;
  reason: string;
  amount: number;
}

interface CheckoutModalProps {
  itemName: string;
  amount: number;
  billingCadence: MarketplaceBillingCadence;
  destinationName: string;
  buyerBalance: number;
  isConselheiro: boolean;
  pot: NationalPot | null;
  onClose: () => void;
  onSuccess?: () => void;
  /** Paga da carteira pessoal — chama `transferDracmas` + grava o resultado no Firestore, devolve o recibo. */
  payNow: () => Promise<CheckoutReceipt>;
  /** Propõe pagar com o Pote Nacional do próprio país — fica pendente até o Representante aprovar. */
  payWithNationalPot: () => Promise<void>;
}

type CheckoutStep = 'confirm' | 'processing' | 'receipt' | 'pending';

const BILLING_CADENCE_LABEL: Record<MarketplaceBillingCadence, string> = {
  once: 'Pagamento único',
  monthly: 'Cobrança mensal',
};

function formatDateTime(date: Date): string {
  return date.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/**
 * Checkout de verdade — confirmação (saldo, taxa, destino) antes de qualquer
 * chamada de rede, depois recibo (ou pendência, se pago com o Pote
 * Nacional). Reusado pelos 3 fluxos de pagamento do Marketplace
 * (`Marketplace.jsx`): pagar pedido, comprar oferta, renovar assinatura.
 */
export default function CheckoutModal({
  itemName,
  amount,
  billingCadence,
  destinationName,
  buyerBalance,
  isConselheiro,
  pot,
  onClose,
  onSuccess,
  payNow,
  payWithNationalPot,
}: CheckoutModalProps) {
  const [step, setStep] = useState<CheckoutStep>('confirm');
  const [useNationalPot, setUseNationalPot] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<CheckoutReceipt | null>(null);

  const fee = Math.round(amount * (MARKETPLACE_FEE_PERCENT / 100));
  const total = amount + fee;

  const potAvailable = pot ? pot.balance - pot.reserved : 0;
  const canUseNationalPot = isConselheiro && pot !== null && potAvailable >= total;
  const hasEnoughBalance = buyerBalance >= total;
  const canConfirm = useNationalPot ? canUseNationalPot : hasEnoughBalance;

  const handleConfirm = async () => {
    setError(null);
    setStep('processing');
    try {
      if (useNationalPot) {
        await payWithNationalPot();
        setStep('pending');
      } else {
        const result = await payNow();
        setReceipt(result);
        setStep('receipt');
      }
      onSuccess?.();
    } catch (confirmError) {
      setError(confirmError instanceof Error ? confirmError.message : 'Não foi possível concluir o pagamento.');
      setStep('confirm');
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        {(step === 'confirm' || step === 'processing') && (
          <>
            <div className="mb-5 pr-8">
              <span className="text-[10px] font-black uppercase tracking-widest text-cyan-500">Checkout</span>
              <h2 className="text-xl font-bold text-white leading-tight">{itemName}</h2>
            </div>

            <div className="p-4 bg-white/5 rounded-xl border border-white/5 mb-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>Subtotal</span>
                <span className="font-mono">{amount.toLocaleString('pt-BR')} Ð</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Taxa da CMT ({MARKETPLACE_FEE_PERCENT}%)</span>
                <span className="font-mono">{fee.toLocaleString('pt-BR')} Ð</span>
              </div>
              <div className="flex justify-between text-white font-bold border-t border-white/10 pt-2">
                <span>Total</span>
                <span className="font-mono">{total.toLocaleString('pt-BR')} Ð</span>
              </div>
              <p className="text-[11px] text-slate-500 font-mono pt-1">{BILLING_CADENCE_LABEL[billingCadence]}</p>
            </div>

            <div className="flex items-center gap-3 p-3 bg-black/30 rounded-xl border border-white/5 mb-4">
              <User className="w-4 h-4 text-cyan-400 shrink-0" />
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-bold">Recebe os Dracmas</p>
                <p className="text-sm text-slate-100 font-bold">{destinationName} <span className="text-slate-500 font-normal">· Membro</span></p>
              </div>
            </div>

            {canUseNationalPot && (
              <label className="flex items-start gap-2.5 p-3 bg-violet-500/5 border border-violet-500/20 rounded-xl mb-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useNationalPot}
                  onChange={(e) => setUseNationalPot(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-white/20 bg-slate-900/80 accent-violet-500"
                />
                <span className="text-xs text-slate-300">
                  <span className="flex items-center gap-1.5 font-bold text-violet-300 mb-0.5">
                    <Landmark className="w-3.5 h-3.5" /> Pagar com o Pote Nacional
                  </span>
                  Exige aprovação do Representante do Dominatium antes de o vendedor receber.
                </span>
              </label>
            )}

            {!canConfirm && !useNationalPot && (
              <div className="flex items-start gap-2 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 mb-4">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                Saldo insuficiente: você tem {buyerBalance.toLocaleString('pt-BR')} Ð, precisa de {total.toLocaleString('pt-BR')} Ð.
              </div>
            )}
            {error && <p className="text-xs text-rose-400 mb-4">{error}</p>}

            <button
              type="button"
              disabled={!canConfirm || step === 'processing'}
              onClick={() => void handleConfirm()}
              className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed p-3 rounded-lg font-bold uppercase tracking-widest text-slate-950 transition-all flex items-center justify-center gap-2"
            >
              {step === 'processing' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : useNationalPot ? (
                'Propor ao Representante'
              ) : (
                'Pagar'
              )}
            </button>
          </>
        )}

        {step === 'receipt' && receipt && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 mb-2 pr-8">
              <div className="p-3 rounded-xl bg-emerald-500/10">
                <ScrollText className="w-8 h-8 text-emerald-400" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500">Pagamento confirmado</span>
                <h2 className="text-lg font-bold text-white leading-tight font-mono">{receipt.transactionId}</h2>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 bg-black/30 rounded-lg border border-white/5">
                <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Origem</p>
                <p className="text-slate-200 text-xs truncate">{receipt.originName}</p>
              </div>
              <div className="p-3 bg-black/30 rounded-lg border border-white/5">
                <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Destino</p>
                <p className="text-slate-200 text-xs truncate">{receipt.destinationName}</p>
              </div>
              <div className="p-3 bg-black/30 rounded-lg border border-white/5">
                <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Valor</p>
                <p className="font-bold text-emerald-400 font-mono">{receipt.amount.toLocaleString('pt-BR')} Ð</p>
              </div>
              <div className="p-3 bg-black/30 rounded-lg border border-white/5">
                <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Data</p>
                <p className="text-slate-200 text-xs">{formatDateTime(new Date())}</p>
              </div>
            </div>
            <div className="p-3 bg-black/30 rounded-lg border border-white/5">
              <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Motivo</p>
              <p className="text-slate-200 text-sm">{receipt.reason}</p>
            </div>

            <p className="flex items-center gap-2 text-[11px] text-slate-500 font-mono">
              <Lock className="w-3.5 h-3.5" /> O vendedor já foi notificado do recebimento.
            </p>

            <button
              type="button"
              onClick={onClose}
              className="w-full bg-white/5 hover:bg-white/10 border border-white/10 p-3 rounded-lg font-bold uppercase tracking-widest text-slate-200 text-xs transition-colors"
            >
              Fechar
            </button>
          </div>
        )}

        {step === 'pending' && (
          <div className="space-y-4 text-center py-4">
            <div className="mx-auto w-14 h-14 rounded-xl bg-violet-500/10 flex items-center justify-center">
              <Landmark className="w-7 h-7 text-violet-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Solicitação enviada</h2>
              <p className="text-sm text-slate-400 mt-1">
                O pagamento de {total.toLocaleString('pt-BR')} Ð para "{itemName}" via Pote Nacional aguarda a
                aprovação do Representante do Dominatium.
              </p>
            </div>
            <a
              href="/dominatium"
              className="inline-flex w-full items-center justify-center gap-2 bg-violet-600 hover:bg-violet-500 p-3 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors"
            >
              Acompanhar na Central do Dominatium
            </a>
            <button
              type="button"
              onClick={onClose}
              className="w-full bg-white/5 hover:bg-white/10 border border-white/10 p-3 rounded-lg font-bold uppercase tracking-widest text-slate-200 text-xs transition-colors"
            >
              Fechar
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
