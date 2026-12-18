import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, Send, ShieldAlert } from 'lucide-react';
import { transferDracmas } from '../../services/economyService';
import { createNotification } from '../../services/notificationService';
import { useUsers } from '../../hooks/useUsers';
import { useSound } from '../../hooks/useSound';
import { amountProblem, formatDracmas } from '../../utils/dracmas';
import AmountField from './AmountField';
import DracmaAmount from './DracmaAmount';
import MemberPicker from './MemberPicker';

interface TransferPanelProps {
  currentUserId: string;
  currentUserName?: string;
  currentBalance: number;
  /** Chamado depois de uma transferência concluída (recarregar extrato e saldo). */
  onTransferred?: () => void | Promise<void>;
}

type Step = 'closed' | 'form' | 'review' | 'done';

interface Receipt {
  toName: string;
  amount: number;
  newBalance: number;
}

const primaryButton =
  'flex-1 h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-black uppercase tracking-widest transition-colors disabled:opacity-40 disabled:cursor-not-allowed';
const secondaryButton =
  'h-11 px-4 inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 text-xs font-bold uppercase tracking-widest text-slate-300 hover:bg-white/5 transition-colors disabled:opacity-40';

/**
 * Enviar Dracmas a outro membro, em três passos: escolher + valor → revisar → recibo.
 * O erro da API aparece dentro do painel (não em pop-up) e a tela nunca fica sem saída.
 */
export default function TransferPanel({ currentUserId, currentUserName, currentBalance, onTransferred }: TransferPanelProps) {
  const { users, loading: loadingUsers } = useUsers(currentUserId);
  const { play } = useSound();

  const [step, setStep] = useState<Step>('closed');
  const [recipientUid, setRecipientUid] = useState('');
  const [amount, setAmount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  const recipient = useMemo(() => users.find((user) => user.uid === recipientUid), [users, recipientUid]);
  const problem = amountProblem(amount, currentBalance);
  const canReview = Boolean(recipient) && problem === null;

  const reset = () => {
    setStep('closed');
    setRecipientUid('');
    setAmount(0);
    setError(null);
    setReceipt(null);
  };

  const confirm = async () => {
    if (!recipient || problem !== null) return;
    setBusy(true);
    setError(null);
    try {
      const result = await transferDracmas(recipient.uid, amount);
      createNotification({
        userId: recipient.uid,
        title: 'Dracmas recebidos',
        message: `Você recebeu ${formatDracmas(amount)} de ${currentUserName || 'um membro'}.`,
        type: 'success',
      }).catch((notificationError) => console.error('Erro ao notificar recebimento de Dracmas:', notificationError));

      setReceipt({ toName: recipient.name, amount, newBalance: result.senderBalance });
      setStep('done');
      play('coin');
      await onTransferred?.();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Não foi possível concluir a transferência.');
      setStep('form');
    } finally {
      setBusy(false);
    }
  };

  if (step === 'closed') {
    return (
      <button
        type="button"
        data-tutorial="transfer-open"
        onClick={() => setStep('form')}
        className="medieval-bronze w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-300 text-xs font-black uppercase tracking-widest hover:bg-amber-500/20 transition-colors"
      >
        <Send className="w-4 h-4" aria-hidden="true" /> Enviar Dracmas
      </button>
    );
  }

  if (step === 'done' && receipt) {
    return (
      <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-4">
        <div className="flex items-center gap-2 text-emerald-300">
          <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          <p className="text-sm font-black uppercase tracking-widest">Enviado</p>
        </div>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-slate-400">Para</dt>
            <dd className="font-bold text-white truncate">{receipt.toName}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-400">Valor</dt>
            <dd><DracmaAmount value={receipt.amount} tone="gold" /></dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-white/5 pt-2">
            <dt className="text-slate-400">Seu novo saldo</dt>
            <dd><DracmaAmount value={receipt.newBalance} /></dd>
          </div>
        </dl>
        <div className="flex gap-2">
          <button type="button" onClick={reset} className={`${secondaryButton} flex-1`}>Fechar</button>
          <button
            type="button"
            onClick={() => {
              setStep('form');
              setRecipientUid('');
              setAmount(0);
              setReceipt(null);
            }}
            className={primaryButton}
          >
            Enviar outra
          </button>
        </div>
      </div>
    );
  }

  if (step === 'review' && recipient) {
    const after = currentBalance - amount;
    return (
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-4">
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Revise antes de enviar</p>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-slate-400">Para</dt>
            <dd className="font-bold text-white truncate">{recipient.name}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-400">Valor</dt>
            <dd><DracmaAmount value={amount} tone="gold" size="lg" /></dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-white/5 pt-2">
            <dt className="text-slate-400">Saldo depois</dt>
            <dd className="flex items-center gap-2">
              <DracmaAmount value={currentBalance} tone="muted" size="sm" className="line-through" />
              <ArrowRight className="w-3 h-3 text-slate-600" aria-hidden="true" />
              <DracmaAmount value={after} />
            </dd>
          </div>
        </dl>
        <p className="flex gap-2 text-[11px] text-slate-500">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-amber-500/70" aria-hidden="true" />
          Transferências entre membros são definitivas: só quem recebe pode devolver.
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={() => setStep('form')} disabled={busy} className={secondaryButton}>
            <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Voltar
          </button>
          <button type="button" onClick={() => void confirm()} disabled={busy} className={primaryButton}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Send className="w-4 h-4" aria-hidden="true" />}
            {busy ? 'Enviando…' : 'Confirmar'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-4">
      <div data-tutorial="transfer-recipient">
        <MemberPicker label="Para quem" members={users} selectedUid={recipientUid} onSelect={setRecipientUid} loading={loadingUsers} />
      </div>
      <div data-tutorial="transfer-amount">
        <AmountField label="Quanto" value={amount} onChange={setAmount} balance={currentBalance} />
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button type="button" onClick={reset} className={secondaryButton}>Cancelar</button>
        <button type="button" data-tutorial="transfer-review" onClick={() => setStep('review')} disabled={!canReview} className={primaryButton}>
          Revisar <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
