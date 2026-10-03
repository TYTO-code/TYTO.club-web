import { useState } from 'react';
import { Loader2, Scroll } from 'lucide-react';
import { proposePolisCouncilRequest } from '../../services/polisCouncilRequestService';
import { useAlertModal } from '../AlertModalProvider';
import { POLIS_COUNCIL_REQUEST_KIND_LABEL, type PolisCouncilRequest, type PolisCouncilRequestKind } from '../../types/polisCouncilRequest';
import type { Polis } from '../../types/polis';

interface PolisCouncilRequestsPanelProps {
  polis: Polis;
  requests: PolisCouncilRequest[];
  loading: boolean;
  currentUid: string;
  currentName: string;
}

const STATUS_LABEL: Record<string, string> = {
  pending_approval: 'Pendente',
  approved: 'Aprovada',
  denied: 'Negada',
};

export default function PolisCouncilRequestsPanel({ polis, requests, loading, currentUid, currentName }: PolisCouncilRequestsPanelProps) {
  const { showAlert } = useAlertModal();
  const [kind, setKind] = useState<PolisCouncilRequestKind>('estrutura_administrativa');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!description.trim()) {
      showAlert('Descreva a solicitação.', { type: 'warning' });
      return;
    }

    setIsSubmitting(true);
    try {
      await proposePolisCouncilRequest({
        polisId: polis.id,
        polisName: polis.name,
        countryCode: polis.countryCode,
        kind,
        proposedByUid: currentUid,
        proposedByName: currentName,
        description: description.trim(),
      });
      setDescription('');
      showAlert('Solicitação enviada ao Conselho.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível enviar a solicitação.', { type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <Scroll className="w-4 h-4 text-emerald-400" />
        Solicitações ao Conselho Régio
      </h3>
      <p className="text-xs text-slate-500 mb-4">
        Estrutura administrativa permanente (aprovação automática em 7 dias sem decisão), decisão que
        afeta outra Polis/o reino, ou acionamento da Guarda Pretoriana - estas duas últimas exigem
        decisão ativa, sem aprovação por silêncio (Art. 5º).
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 mb-5">
        <select
          value={kind}
          onChange={(event) => setKind(event.target.value as PolisCouncilRequestKind)}
          disabled={isSubmitting}
          className="sm:w-72 bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-slate-200 h-11 px-3 outline-none transition-all cursor-pointer disabled:opacity-50"
        >
          {Object.entries(POLIS_COUNCIL_REQUEST_KIND_LABEL).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Descrição da solicitação"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          disabled={isSubmitting}
          className="flex-1 bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-white h-11 px-3 outline-none transition-all disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={isSubmitting || !description.trim()}
          className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-5 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center justify-center gap-2"
        >
          {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enviar'}
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-slate-500 font-mono">Carregando...</p>
      ) : requests.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono">Nenhuma solicitação ainda.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {requests.map((request) => (
            <div
              key={request.id}
              className="bg-black/20 border border-white/5 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
            >
              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-500">{POLIS_COUNCIL_REQUEST_KIND_LABEL[request.kind]}</p>
                <p className="text-sm text-slate-200">{request.description}</p>
                {request.status !== 'pending_approval' && request.decisionNote && (
                  <p className="text-xs text-slate-500 mt-1">Nota: {request.decisionNote}</p>
                )}
              </div>
              <span
                className={`text-[10px] uppercase tracking-widest font-bold px-2 py-1 rounded-md w-fit shrink-0 ${
                  request.status === 'approved'
                    ? 'bg-emerald-500/10 text-emerald-400'
                    : request.status === 'denied'
                    ? 'bg-red-500/10 text-red-400'
                    : 'bg-amber-500/10 text-amber-400'
                }`}
              >
                {STATUS_LABEL[request.status] ?? request.status}
                {request.autoApproved ? ' · por silêncio' : ''}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
