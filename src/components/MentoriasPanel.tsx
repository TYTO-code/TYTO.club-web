import { useState } from 'react';
import { GraduationCap, Check, X, Star, Coins } from 'lucide-react';
import { useMyMentorias } from '../hooks/useMyMentorias';
import { confirmMentoria, declineMentoria } from '../services/duxMentoriaService';
import { useAlertModal } from './AlertModalProvider';
import type { DuxMentoria, DuxMentoriaStatus } from '../types/duxMentoria';

interface MentoriasPanelProps {
  userId?: string;
}

const STATUS_LABELS: Record<DuxMentoriaStatus, string> = {
  pendente_confirmacao: 'Aguardando confirmação',
  confirmada: 'Confirmada',
  concluida_pendente_pagamento: 'Aguardando pagamento (CMT)',
  concluida: 'Concluída',
  cancelada: 'Cancelada',
};

const STATUS_COLORS: Record<DuxMentoriaStatus, string> = {
  pendente_confirmacao: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  confirmada: 'text-[#8C04EC] bg-[#8C04EC]/10 border-[#8C04EC]/20',
  concluida_pendente_pagamento: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  concluida: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  cancelada: 'text-slate-500 bg-slate-500/10 border-slate-500/20',
};

export default function MentoriasPanel({ userId }: MentoriasPanelProps) {
  const { asMentee, asDux, loading } = useMyMentorias(userId);
  const { showAlert } = useAlertModal();
  const [respondingId, setRespondingId] = useState<string | null>(null);

  const pendingAsMentee = asMentee.filter((m) => m.status === 'pendente_confirmacao');
  const otherMentorias = [
    ...asMentee.filter((m) => m.status !== 'pendente_confirmacao'),
    ...asDux,
  ];

  if (!userId || loading || (pendingAsMentee.length === 0 && otherMentorias.length === 0)) {
    return null;
  }

  const handleRespond = async (mentoria: DuxMentoria, accept: boolean) => {
    if (!userId) return;
    setRespondingId(mentoria.id);
    try {
      if (accept) {
        await confirmMentoria(mentoria.id, userId);
        showAlert('Mentoria confirmada! Ao concluir a missão, seu Dux receberá a recompensa dele.', { type: 'success' });
      } else {
        await declineMentoria(mentoria.id, userId);
        showAlert('Mentoria recusada.', { type: 'info' });
      }
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Erro ao responder à mentoria.', { type: 'error' });
    } finally {
      setRespondingId(null);
    }
  };

  return (
    <div className="w-full pt-8 border-t border-white/5">
      <div className="flex items-center gap-2 mb-6">
        <GraduationCap className="w-5 h-5 text-[#8C04EC]" />
        <h2 className="text-xl font-black uppercase tracking-tight text-white">Mentorias (Dux Vecturium)</h2>
      </div>

      {pendingAsMentee.length > 0 && (
        <div className="space-y-3 mb-6">
          {pendingAsMentee.map((mentoria) => (
            <div
              key={mentoria.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-amber-500/5 border border-amber-500/20"
            >
              <div>
                <p className="text-sm text-slate-200">
                  <span className="font-bold text-white">{mentoria.duxName}</span> quer te mentorar em{' '}
                  <span className="font-bold text-white">"{mentoria.missionTitle}"</span>
                </p>
                <p className="text-[11px] text-slate-500 font-mono mt-1">
                  Isso não muda sua recompensa - o Dux recebe um bônus adicional de +40% XP/Dracmas dele.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={respondingId === mentoria.id}
                  onClick={() => void handleRespond(mentoria, true)}
                  className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-widest text-white transition-colors"
                >
                  <Check className="w-3.5 h-3.5" /> Confirmar
                </button>
                <button
                  type="button"
                  disabled={respondingId === mentoria.id}
                  onClick={() => void handleRespond(mentoria, false)}
                  className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 disabled:opacity-50 px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-widest text-slate-300 border border-white/10 transition-colors"
                >
                  <X className="w-3.5 h-3.5" /> Recusar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {otherMentorias.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {otherMentorias.map((mentoria) => {
            const isDuxRole = mentoria.duxUid === userId;
            return (
              <div key={mentoria.id} className="p-4 rounded-xl bg-slate-900/50 border border-white/5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[9px] font-mono uppercase bg-slate-950 text-slate-400 px-2 py-0.5 rounded border border-white/5 tracking-wider">
                    {isDuxRole ? 'Como Dux' : 'Como mentorado'}
                  </span>
                  <span className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded-md border ${STATUS_COLORS[mentoria.status]}`}>
                    {STATUS_LABELS[mentoria.status]}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-slate-100 line-clamp-1">{mentoria.missionTitle}</h4>
                <p className="text-xs text-slate-400 mt-1">
                  {isDuxRole ? `Mentorado: ${mentoria.mentoradoName}` : `Dux: ${mentoria.duxName}`}
                </p>
                {isDuxRole && (
                  <div className="flex items-center gap-3 mt-2 text-[11px] font-mono text-slate-500">
                    <span className="flex items-center gap-1">
                      <Star className="w-3 h-3 text-[#8C04EC]" /> +{Math.round((mentoria.rewardXp ?? 0) * 0.4)} XP
                    </span>
                    <span className="flex items-center gap-1">
                      <Coins className="w-3 h-3 text-emerald-400" /> +{Math.round((mentoria.rewardDracmas ?? 0) * 0.4)} Ð
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
