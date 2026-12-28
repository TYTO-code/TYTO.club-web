import { useState } from 'react';
import { AlertTriangle, Loader2, LogOut } from 'lucide-react';
import { useOpenTribunoRemovals } from '../../hooks/useTribunoRemovals';
import { resignTribuno } from '../../services/tribunoRemovalService';
import type { Polis } from '../../types/polis';
import { MAX_RESIGNATION_MESSAGE, TRIBUNO_REMOVAL_GROUND_LABELS, tribunoRemovalSummary } from '../../utils/tribunoRemoval';
import { useAlertModal } from '../AlertModalProvider';

interface TribunoMandateCardProps {
  polis: Polis;
  currentUid: string;
}

/**
 * Situação do mandato no painel do Tribuno (`docs/ADMINISTRACAO_POLIS.md` Art. 6º §2º): mostra se há
 * votação de destituição ou não-renovação aberta contra ele e oferece a renúncia (`docs/TRIBUNO.md`,
 * "Renúncia": a qualquer momento, efeito imediato, comunicada ao Conselho). Quem grava é a API.
 */
export default function TribunoMandateCard({ polis, currentUid }: TribunoMandateCardProps) {
  const { showAlert, showConfirm } = useAlertModal();
  const { removals } = useOpenTribunoRemovals({ polisId: polis.id });
  const [formOpen, setFormOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleResign() {
    const confirmed = await showConfirm(
      `Renunciar ao cargo de Tribuno de ${polis.name}? O efeito é imediato e não depende de aprovação. Você continua membro da TYTO, com patente e Dracmas, e o Conselho do reino será avisado.`,
      { title: 'Renunciar ao cargo', confirmLabel: 'Renunciar', tone: 'danger' }
    );
    if (!confirmed) return;
    setSubmitting(true);
    try {
      await resignTribuno({ polisId: polis.id, message: message.trim() });
      showAlert('Renúncia registrada. O Conselho do reino foi avisado.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível renunciar.', { type: 'error' });
      setSubmitting(false);
    }
  }

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6 flex flex-col gap-4">
      {removals.map((removal) => {
        const summary = tribunoRemovalSummary(removal, currentUid);
        return (
          <div key={removal.id} className="border border-rose-500/30 bg-rose-500/[0.06] rounded-lg p-4 flex flex-col gap-1.5">
            <p className="text-xs font-bold uppercase tracking-widest text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              {TRIBUNO_REMOVAL_GROUND_LABELS[removal.ground] ?? removal.ground} em votação no Conselho
            </p>
            <p className="text-xs text-slate-300 break-words">{removal.reason}</p>
            <p className="text-[10px] text-slate-500 font-mono">
              Proposta de {removal.proposedByName} · {summary.voted} de {summary.total} Conselheiros já votaram (voto secreto)
            </p>
          </div>
        );
      })}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between lg:flex-col lg:items-start gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Mandato</p>
          <p className="text-xs text-slate-400 max-w-xl">
            Você pode renunciar a qualquer momento. A Pólis fica sem Tribuno, o Conselho exerce o cargo até a posse de
            quem for eleito e a eleição pode ser aberta na hora.
          </p>
        </div>
        {!formOpen && (
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-rose-400 hover:text-rose-300 transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
            Renunciar ao cargo
          </button>
        )}
      </div>

      {formOpen && (
        <div className="flex flex-col gap-3">
          <textarea
            placeholder="Mensagem ao Conselho (opcional)"
            value={message}
            maxLength={MAX_RESIGNATION_MESSAGE}
            disabled={submitting}
            onChange={(e) => setMessage(e.target.value)}
            className="bg-black/50 border border-white/10 rounded-lg text-sm text-white px-3 py-2 outline-none resize-none h-20"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={handleResign}
              className="bg-rose-600 hover:bg-rose-500 disabled:opacity-50 px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest text-white flex items-center gap-2"
            >
              {submitting && <Loader2 className="w-3 h-3 animate-spin" />}
              Confirmar renúncia
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-white"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
