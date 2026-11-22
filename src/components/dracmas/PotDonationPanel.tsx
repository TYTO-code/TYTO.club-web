import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Crown, Landmark, Loader2, ShieldAlert } from 'lucide-react';
import { donateToPot, listPotDonations, type PotDonation } from '../../services/economyService';
import { useNationalPots } from '../../hooks/useNationalPots';
import { useCountryOptions } from '../../hooks/useCountryOptions';
import { useSound } from '../../hooks/useSound';
import { amountProblem } from '../../utils/dracmas';
import { donatableKingdoms, donationCapProblem, newDonationRequestId } from '../../utils/potDonations';
import AmountField from './AmountField';
import DracmaAmount from './DracmaAmount';

interface PotDonationPanelProps {
  currentBalance: number;
  /** Reino do membro (`users/{uid}.countryCode`): aparece primeiro na lista. */
  countryCode?: string | null;
  /** Chamado depois de uma doação concluída (recarregar extrato). */
  onDonated?: () => void | Promise<void>;
}

type Step = 'closed' | 'form' | 'review' | 'done';

const primaryButton =
  'flex-1 h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-black uppercase tracking-widest transition-colors disabled:opacity-40 disabled:cursor-not-allowed';
const secondaryButton =
  'h-11 px-4 inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 text-xs font-bold uppercase tracking-widest text-slate-300 hover:bg-white/5 transition-colors disabled:opacity-40';

/**
 * Doar Dracmas ao Pote Régio de qualquer reino: escolher reino + valor → revisar → recibo, com o
 * histórico de doações do Pote escolhido (o nome de quem doa é público). A API decide tudo; o
 * `requestId` é gerado ao revisar e reenviado igual numa nova tentativa, então não doa duas vezes.
 */
export default function PotDonationPanel({ currentBalance, countryCode, onDonated }: PotDonationPanelProps) {
  const { pots } = useNationalPots();
  const countryOptions = useCountryOptions();
  const { play } = useSound();

  const kingdoms = useMemo(
    () => donatableKingdoms(pots.map((pot) => pot.countryCode), countryCode, countryOptions),
    [pots, countryCode, countryOptions]
  );

  const [step, setStep] = useState<Step>('closed');
  const [kingdomCode, setKingdomCode] = useState('');
  const [amount, setAmount] = useState(0);
  const [requestId, setRequestId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newBalance, setNewBalance] = useState<number | null>(null);
  const [historyResult, setHistoryResult] = useState<{ key: string; items: PotDonation[]; failed: boolean } | null>(null);

  const selectedCode = kingdomCode || kingdoms[0]?.code || '';
  const kingdom = kingdoms.find((item) => item.code === selectedCode);
  const potBalance = pots.find((pot) => pot.countryCode === selectedCode)?.balance ?? 0;
  const problem = amountProblem(amount, currentBalance) ?? donationCapProblem(amount);
  const canReview = Boolean(kingdom) && problem === null;

  // Recarrega ao trocar de reino e depois de cada doação (o saldo novo muda a chave).
  const historyKey = `${selectedCode}:${newBalance ?? ''}`;
  const historyOpen = step !== 'closed' && Boolean(selectedCode);
  useEffect(() => {
    if (!historyOpen) return;
    let cancelled = false;
    listPotDonations(selectedCode)
      .then((items) => {
        if (!cancelled) setHistoryResult({ key: historyKey, items, failed: false });
      })
      .catch(() => {
        if (!cancelled) setHistoryResult({ key: historyKey, items: [], failed: true });
      });
    return () => {
      cancelled = true;
    };
  }, [historyOpen, selectedCode, historyKey]);
  const historyState: 'idle' | 'loading' | 'error' =
    historyResult?.key !== historyKey ? 'loading' : historyResult.failed ? 'error' : 'idle';
  const history = historyResult?.key === historyKey ? historyResult.items : [];

  const reset = () => {
    setStep('closed');
    setKingdomCode('');
    setAmount(0);
    setRequestId('');
    setError(null);
    setNewBalance(null);
  };

  const review = () => {
    setRequestId(newDonationRequestId());
    setStep('review');
  };

  const confirm = async () => {
    if (!kingdom || problem !== null || !requestId) return;
    setBusy(true);
    setError(null);
    try {
      const result = await donateToPot(kingdom.code, amount, requestId);
      setNewBalance(result.donorBalance);
      setStep('done');
      play('coin');
      await onDonated?.();
    } catch (failure) {
      // Mantém o mesmo requestId: se a doação chegou a ser gravada, a nova tentativa não debita de novo.
      setError(failure instanceof Error ? failure.message : 'Não foi possível concluir a doação.');
    } finally {
      setBusy(false);
    }
  };

  if (step === 'closed') {
    return (
      <button
        type="button"
        onClick={() => setStep('form')}
        className="medieval-stone w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] text-slate-200 text-xs font-black uppercase tracking-widest hover:bg-white/[0.06] transition-colors"
      >
        <Landmark className="w-4 h-4 text-amber-400" aria-hidden="true" /> Doar ao Pote Régio
      </button>
    );
  }

  const historyList = (
    <div className="border-t border-white/5 pt-3">
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
        Doações ao Pote {kingdom ? `· ${kingdom.label}` : ''}
      </p>
      {historyState === 'loading' && <p className="text-xs text-slate-500">Carregando…</p>}
      {historyState === 'error' && <p className="text-xs text-slate-500">Não foi possível carregar o histórico.</p>}
      {historyState === 'idle' && history.length === 0 && <p className="text-xs text-slate-500">Nenhuma doação ainda.</p>}
      {historyState === 'idle' && history.length > 0 && (
        <ul className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
          {history.map((donation) => (
            <li key={donation.id} className="flex items-center justify-between gap-3 text-xs">
              <span className="truncate text-slate-300">
                {donation.donorName}
                {donation.createdAt && (
                  <span className="ml-2 text-slate-500">{new Date(donation.createdAt).toLocaleDateString('pt-BR')}</span>
                )}
              </span>
              <DracmaAmount value={donation.amount} size="sm" tone="gold" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  if (step === 'done' && kingdom) {
    return (
      <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-4">
        <div className="flex items-center gap-2 text-emerald-300">
          <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          <p className="text-sm font-black uppercase tracking-widest">Doação registrada</p>
        </div>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-slate-400">Pote</dt>
            <dd className="font-bold text-white truncate">{kingdom.label}</dd>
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
        {historyList}
        <button type="button" onClick={reset} className={`${secondaryButton} w-full`}>Fechar</button>
      </div>
    );
  }

  if (step === 'review' && kingdom) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-4">
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Revise antes de doar</p>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-slate-400">Pote Régio</dt>
            <dd className="font-bold text-white truncate">{kingdom.label}</dd>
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
    );
  }

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-4">
      {kingdoms.length === 0 ? (
        <p className="text-xs text-slate-400">Nenhum Pote Régio disponível para doação ainda.</p>
      ) : (
        <>
          <div>
            <label htmlFor="pot-donation-kingdom" className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">
              Para qual reino
            </label>
            <select
              id="pot-donation-kingdom"
              value={selectedCode}
              onChange={(event) => setKingdomCode(event.target.value)}
              className="w-full h-12 rounded-lg border border-white/10 bg-black/40 px-3 text-sm text-white outline-none focus:border-amber-500/60"
            >
              {kingdoms.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}{item.own ? ' · seu reino' : ''}
                </option>
              ))}
            </select>
            <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-500">
              <Crown className="w-3 h-3 text-amber-500/70" aria-hidden="true" /> Saldo do Pote: <DracmaAmount value={potBalance} size="sm" />
            </p>
          </div>
          <AmountField label="Quanto" value={amount} onChange={setAmount} balance={currentBalance} />
          {amount > 0 && donationCapProblem(amount) && <p role="alert" className="text-[11px] text-rose-400">{donationCapProblem(amount)}</p>}
        </>
      )}

      {historyList}

      <div className="flex gap-2">
        <button type="button" onClick={reset} className={secondaryButton}>Cancelar</button>
        <button type="button" onClick={review} disabled={!canReview} className={primaryButton}>
          Revisar <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
