import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Landmark, Loader2, ShieldAlert } from 'lucide-react';
import { donateToPot } from '../../services/economyService';
import { useNationalPots } from '../../hooks/useNationalPots';
import { useSound } from '../../hooks/useSound';
import { amountProblem } from '../../utils/dracmas';
import { donationCapProblem, kingdomAcceptsDonation, newDonationRequestId } from '../../utils/potDonations';
import AmountField from './AmountField';
import DracmaAmount from './DracmaAmount';
import PotDonationHistory from './PotDonationHistory';
import OfficePrizeHistory from '../office-prize/OfficePrizeHistory';

interface PotDonationPanelProps {
  /** Reino (país) do Pote que recebe a doação. */
  countryCode?: string;
  /** Nome do reino, para o texto ("Brasil"). */
  countryName: string;
  currentBalance: number;
  /** Reino do próprio membro (`users/{uid}.countryCode`): sempre pode receber doação. */
  ownCountryCode?: string | null;
}

type Step = 'closed' | 'form' | 'review' | 'done';

const primaryButton =
  'flex-1 h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-black uppercase tracking-widest transition-colors disabled:opacity-40 disabled:cursor-not-allowed';
const secondaryButton =
  'h-11 px-4 inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 text-xs font-bold uppercase tracking-widest text-slate-300 hover:bg-white/5 transition-colors disabled:opacity-40';

/**
 * Doar Dracmas ao Pote Régio do reino selecionado no mapa (`/mapa-polis`): valor → revisar → recibo, com o
 * histórico de doações do Pote (o nome de quem doa é público). A API decide tudo; o `requestId` nasce ao
 * revisar e é reenviado igual em "Tentar de novo", então a doação não é cobrada duas vezes.
 */
export default function PotDonationPanel({ countryCode, countryName, currentBalance, ownCountryCode }: PotDonationPanelProps) {
  const { pots } = useNationalPots();
  const { play } = useSound();

  const [step, setStep] = useState<Step>('closed');
  const [amount, setAmount] = useState(0);
  const [requestId, setRequestId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newBalance, setNewBalance] = useState<number | null>(null);

  const potCodes = pots.map((pot) => pot.countryCode);
  if (!countryCode || !kingdomAcceptsDonation(countryCode, potCodes, ownCountryCode)) return null;

  const code = countryCode.toUpperCase();
  const potBalance = pots.find((pot) => pot.countryCode === code)?.balance ?? 0;
  const problem = amountProblem(amount, currentBalance) ?? donationCapProblem(amount);
  const title = `Pote Régio · ${countryName}`;

  const reset = () => {
    setStep('closed');
    setAmount(0);
    setRequestId('');
    setError(null);
    setNewBalance(null);
  };

  const confirm = async () => {
    if (problem !== null || !requestId) return;
    setBusy(true);
    setError(null);
    try {
      const result = await donateToPot(code, amount, requestId);
      setNewBalance(result.donorBalance);
      setStep('done');
      play('coin');
    } catch (failure) {
      // Fica na revisão com o mesmo requestId: se a doação chegou a ser gravada, nova tentativa não debita de novo.
      setError(failure instanceof Error ? failure.message : 'Não foi possível concluir a doação.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-2 mb-2">
      {step === 'closed' && (
        <button
          type="button"
          onClick={() => setStep('form')}
          className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-300 text-xs font-black uppercase tracking-widest hover:bg-amber-500/20 transition-colors"
        >
          <Landmark className="w-4 h-4" aria-hidden="true" /> Doar ao Pote de {countryName}
        </button>
      )}

      {step === 'form' && (
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{title}</p>
            <p className="mt-1 text-[11px] text-slate-500">
              Saldo do Pote: <DracmaAmount value={potBalance} size="sm" />
            </p>
          </div>
          <AmountField label="Quanto" value={amount} onChange={setAmount} balance={currentBalance} />
          {amount > 0 && donationCapProblem(amount) && <p role="alert" className="text-[11px] text-rose-400">{donationCapProblem(amount)}</p>}
          <PotDonationHistory countryCode={code} label={countryName} />
          <OfficePrizeHistory countryCode={code} />
          <div className="flex gap-2">
            <button type="button" onClick={reset} className={secondaryButton}>Cancelar</button>
            <button
              type="button"
              disabled={problem !== null}
              onClick={() => { setRequestId(newDonationRequestId()); setError(null); setStep('review'); }}
              className={primaryButton}
            >
              Revisar <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {step === 'review' && (
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-4">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Revise antes de doar</p>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-slate-400">Pote Régio</dt>
              <dd className="font-bold text-white truncate">{countryName}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-400">Valor</dt>
              <dd><DracmaAmount value={amount} tone="gold" size="lg" /></dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-white/5 pt-2">
              <dt className="text-slate-400">Seu saldo depois</dt>
              <dd><DracmaAmount value={currentBalance - amount} /></dd>
            </div>
          </dl>
          <p className="flex gap-2 text-[11px] text-slate-500">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-amber-500/70" aria-hidden="true" />
            A doação é definitiva e seu nome aparece no histórico de doações do Pote. O Pote financia as missões do reino.
          </p>
          {error && (
            <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={() => { setError(null); setStep('form'); }} disabled={busy} className={secondaryButton}>
              <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Voltar
            </button>
            <button type="button" onClick={() => void confirm()} disabled={busy} className={primaryButton}>
              {busy ? <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Landmark className="w-4 h-4" aria-hidden="true" />}
              {busy ? 'Doando…' : error ? 'Tentar de novo' : 'Doar'}
            </button>
          </div>
        </div>
      )}

      {step === 'done' && (
        <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-4">
          <div className="flex items-center gap-2 text-emerald-300">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            <p className="text-sm font-black uppercase tracking-widest">Doação registrada</p>
          </div>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-slate-400">Pote</dt>
              <dd className="font-bold text-white truncate">{countryName}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-400">Valor</dt>
              <dd><DracmaAmount value={amount} tone="gold" /></dd>
            </div>
            {newBalance !== null && (
              <div className="flex justify-between gap-3 border-t border-white/5 pt-2">
                <dt className="text-slate-400">Seu novo saldo</dt>
                <dd><DracmaAmount value={newBalance} /></dd>
              </div>
            )}
          </dl>
          <PotDonationHistory countryCode={code} label={countryName} refreshKey={newBalance ?? ''} />
          <button type="button" onClick={reset} className={`${secondaryButton} w-full`}>Fechar</button>
        </div>
      )}
    </div>
  );
}
