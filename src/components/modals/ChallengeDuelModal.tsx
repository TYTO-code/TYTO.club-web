import AmountField from '../dracmas/AmountField';
import { useState } from 'react';
import { Swords, Loader2, X } from 'lucide-react';
import { useAlertModal } from '../AlertModalProvider';
import { createDuel, type DuelType } from '../../services/duelService';

interface ChallengeDuelModalProps {
  opponent: { id: string; name: string };
  onClose: () => void;
}

const TYPE_LABELS: Record<DuelType, string> = {
  codigo: 'Código',
  hacking: 'Hacking',
  outro: 'Outro',
};

const inputClass =
  'w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500/50';
const labelClass = 'text-[10px] font-bold uppercase tracking-widest text-slate-400';

export default function ChallengeDuelModal({ opponent, onClose }: ChallengeDuelModalProps) {
  const { showAlert } = useAlertModal();
  const [type, setType] = useState<DuelType>('codigo');
  const [customType, setCustomType] = useState('');
  const [rules, setRules] = useState('');
  const [wager, setWager] = useState('');
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    setCreating(true);
    try {
      await createDuel({
        opponentId: opponent.id,
        type,
        customType: type === 'outro' ? customType : undefined,
        rules,
        wagerAmount: Number(wager),
      });
      showAlert('Desafio enviado. Acompanhe em Duelos.', { type: 'success' });
      onClose();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível criar o duelo.', { type: 'error' });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={onClose}>
      <div
        className="relative w-full max-w-md max-h-[88vh] overflow-y-auto p-6 cmd-card"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-cyan-500 to-purple-500" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-4 right-4 p-1 rounded-lg border border-white/5 text-slate-400 hover:text-white hover:bg-white/5 transition-all"
        >
          <X size={16} />
        </button>

        <div className="flex items-center gap-3 mb-1">
          <Swords className="w-6 h-6 text-cyan-400" />
          <h3 className="text-lg font-black text-white uppercase tracking-tight">Desafiar para um duelo</h3>
        </div>
        <p className="text-xs text-slate-500 mb-5">
          Oponente: <span className="text-slate-200 font-bold">{opponent.name}</span>. A aposta só sai da conta de quem
          perdeu quando ele confirma o resultado; em caso de contestação, o Conselho arbitra.
        </p>

        <div className="flex flex-col gap-3">
          <label className={labelClass}>Tipo</label>
          <select value={type} onChange={(e) => setType(e.target.value as DuelType)} className={inputClass}>
            {(Object.keys(TYPE_LABELS) as DuelType[]).map((option) => (
              <option key={option} value={option}>{TYPE_LABELS[option]}</option>
            ))}
          </select>
          {type === 'outro' && (
            <input value={customType} onChange={(e) => setCustomType(e.target.value)} placeholder="Descreva o tipo do duelo" className={inputClass} />
          )}

          <label className={labelClass}>Regras</label>
          <textarea value={rules} onChange={(e) => setRules(e.target.value)} rows={3} placeholder="Como o duelo será decidido?" className={inputClass} />

          <AmountField label="Aposta" value={Number(wager) || 0} onChange={(n) => setWager(n > 0 ? String(n) : '')} hint="A aposta só sai da conta de quem perder, quando ele confirmar o resultado." disabled={creating} />

          <button
            type="button"
            disabled={creating}
            onClick={() => void handleCreate()}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 mt-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold uppercase tracking-widest text-[10px] transition-colors disabled:opacity-50"
          >
            {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Swords className="w-3.5 h-3.5" />}
            Enviar desafio
          </button>
        </div>
      </div>
    </div>
  );
}
