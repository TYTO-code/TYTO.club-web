import { useState } from 'react';
import { X } from 'lucide-react';
import type { Mission } from '../../types/mission';

interface DisputeMissionModalProps {
  mission: Mission;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

export default function DisputeMissionModal({ mission, isSubmitting, onClose, onSubmit }: DisputeMissionModalProps) {
  const [reason, setReason] = useState('');

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-[#0a0a0a] border border-rose-500/20 rounded-2xl p-6 shadow-2xl"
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
          {mission.completedBy?.name && (
            <>
              {' '}· concluída por <span className="text-slate-200 font-bold">{mission.completedBy.name}</span>
            </>
          )}
        </p>

        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Explique por que você acredita que esta missão não foi concluída de fato."
          className="w-full min-h-[100px] bg-black/50 border border-white/10 rounded-lg p-3 text-sm text-white outline-none focus:border-rose-500/50"
        />

        <p className="text-[11px] text-slate-500 mt-3 leading-relaxed">
          Os Conselheiros do país da missão serão notificados e votarão se a contestação procede. Se aceita, a
          missão volta a ficar disponível e o membro perde os Dracmas e 1000 XP concedidos.
        </p>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => onSubmit(reason.trim())}
          className="mt-5 w-full h-11 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-black uppercase tracking-widest text-xs rounded-xl transition-colors"
        >
          {isSubmitting ? 'Enviando...' : 'Enviar Contestação'}
        </button>
      </div>
    </div>
  );
}
