import { useState } from 'react';
import { X, GraduationCap, Star, Coins, Loader2 } from 'lucide-react';
import { useMemberEnrolledMissions } from '../../hooks/useMemberEnrolledMissions';
import { registerMentoria } from '../../services/duxMentoriaService';
import { useAlertModal } from '../AlertModalProvider';

interface DuxMentorshipModalProps {
  dux: { uid: string; name: string };
  mentee: { uid: string; name: string };
  onClose: () => void;
}

export default function DuxMentorshipModal({ dux, mentee, onClose }: DuxMentorshipModalProps) {
  const { missions, loading } = useMemberEnrolledMissions(mentee.uid);
  const { showAlert } = useAlertModal();
  const [registeringId, setRegisteringId] = useState<string | null>(null);

  const handleRegister = async (mission: (typeof missions)[number]) => {
    setRegisteringId(mission.id);
    try {
      await registerMentoria(dux, mentee, mission);
      showAlert(`Mentoria registrada! Aguardando confirmação de ${mentee.name}.`, { type: 'success' });
      onClose();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Erro ao registrar mentoria.', { type: 'error' });
    } finally {
      setRegisteringId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm" onClick={onClose}>
      <div
        className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto bg-[#0a0a0c] border border-cyan-500/20 rounded-2xl p-6 shadow-2xl"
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

        <div className="flex items-center gap-3 mb-1">
          <GraduationCap className="w-5 h-5 text-cyan-400" />
          <h3 className="text-lg font-bold text-white">Mentorar {mentee.name}</h3>
        </div>
        <p className="text-xs text-slate-400 mb-5">
          Escolha uma missão em que {mentee.name} está inscrito(a). Ao registrar, você recebe
          +40% do XP e +40% dos Dracmas da missão quando ela for concluída - mas só depois que{' '}
          {mentee.name} confirmar a mentoria.
        </p>

        {loading ? (
          <p className="text-sm text-slate-500 font-mono text-center py-8">Carregando missões...</p>
        ) : missions.length === 0 ? (
          <p className="text-sm text-slate-500 font-mono text-center py-8">
            {mentee.name} não está inscrito(a) em nenhuma missão pública em aberto no momento.
          </p>
        ) : (
          <div className="space-y-2">
            {missions.map((mission) => (
              <div
                key={mission.id}
                className="flex items-center justify-between gap-3 bg-white/5 border border-white/10 rounded-xl p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">{mission.title}</p>
                  <div className="flex items-center gap-3 mt-1 text-[11px] font-mono text-slate-400">
                    <span className="flex items-center gap-1">
                      <Star className="w-3 h-3 text-cyan-400" /> +{Math.round((mission.rewardXp ?? 0) * 0.4)} XP
                    </span>
                    <span className="flex items-center gap-1">
                      <Coins className="w-3 h-3 text-emerald-400" /> +{Math.round((mission.rewardDracmas ?? 0) * 0.4)} Ð
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={registeringId !== null}
                  onClick={() => void handleRegister(mission)}
                  className="shrink-0 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 px-4 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center gap-2"
                >
                  {registeringId === mission.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Mentorar'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
