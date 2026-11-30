import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { getDisputeQuota, MAX_DISPUTES_PER_MONTH, type DisputeQuota } from '../../services/disputeService';
import { completersOf, type Mission } from '../../types/mission';

interface DisputeMissionModalProps {
  mission: Mission;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

export default function DisputeMissionModal({ mission, isSubmitting, onClose, onSubmit }: DisputeMissionModalProps) {
  const [reason, setReason] = useState('');
  const [quota, setQuota] = useState<DisputeQuota | null>(null);

  useEffect(() => {
    let active = true;
    getDisputeQuota()
      .then((value) => {
        if (active) setQuota(value);
      })
      .catch(() => undefined); // só informativo: quem impõe o limite é a API
    return () => {
      active = false;
    };
  }, []);

  const exhausted = quota !== null && quota.used >= quota.limit;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-slate-950 border border-rose-500/20 rounded-2xl p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-lg font-bold text-white mb-1">Contestar conclusão</h3>
        <p className="text-xs text-slate-400 mb-4">
          Missão: <span className="text-slate-200 font-bold">{mission.title}</span>
          {completersOf(mission).length > 0 && (
            <>
              {' '}· concluída por{' '}
              <span className="text-slate-200 font-bold">
                {completersOf(mission)
                  .map((completer) => completer.name)
                  .join(', ')}
              </span>
            </>
          )}
        </p>

        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Explique por que você acredita que esta missão não foi concluída de fato (mínimo 10 caracteres)."
          maxLength={2000}
          className="w-full min-h-[100px] bg-black/50 border border-white/10 rounded-lg p-3 text-sm text-white outline-none focus:border-rose-500/50"
        />

        <p className="text-[11px] text-slate-500 mt-3 leading-relaxed">
          Os Conselheiros do país da missão e o Tribuno da sua Polis receberão sua explicação por e-mail e votarão
          se a contestação procede; quem consta como concluinte também será avisado. Se aceita, o Dracmas e o XP
          concedidos pela missão são estornados e ela volta a ficar aberta (a patente não muda).
        </p>
        <p className={`text-[11px] mt-2 font-bold ${exhausted ? 'text-rose-400' : 'text-slate-400'}`}>
          {quota
            ? exhausted
              ? `Você já usou as ${quota.limit} contestações deste mês.`
              : `Contestações usadas neste mês: ${quota.used} de ${quota.limit}.`
            : `Limite: ${MAX_DISPUTES_PER_MONTH} contestações por mês.`}
        </p>

        <button
          type="button"
          disabled={isSubmitting || exhausted || reason.trim().length < 10}
          onClick={() => onSubmit(reason.trim())}
          className="mt-5 w-full h-11 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-black uppercase tracking-widest text-xs rounded-xl transition-colors"
        >
          {isSubmitting ? 'Enviando...' : 'Enviar Contestação'}
        </button>
      </div>
    </div>
  );
}
