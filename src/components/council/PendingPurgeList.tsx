import { useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { useApprovedUnpurgedRemovals } from '../../hooks/useMemberRemovalRequests';
import { executeMemberRemovalPurge, previewMemberRemovalPurge } from '../../services/memberRemovalApi';
import { decidingCountry, summarizePlan } from '../../utils/memberRemoval';
import { useAlertModal } from '../AlertModalProvider';

/**
 * Remoções que o Conselho aprovou mas cuja exclusão não concluiu na `TYTO.club-API` (a conta ficou só
 * suspensa). Mostra a simulação antes de apagar; a decisão já foi tomada no voto, aqui só se cumpre.
 * Sem `countryCode`, lista todos os reinos (painel do Conselheiro).
 */
export default function PendingPurgeList({ countryCode }: { countryCode?: string }) {
  const { showAlert, showConfirm } = useAlertModal();
  const all = useApprovedUnpurgedRemovals();
  const requests = countryCode ? all.filter((r) => decidingCountry(r) === countryCode) : all;
  const [busyId, setBusyId] = useState<string | null>(null);

  if (requests.length === 0) return null;

  async function handlePurge(requestId: string, targetName: string) {
    setBusyId(requestId);
    try {
      const plan = await previewMemberRemovalPurge(requestId);
      const lines = summarizePlan(plan);
      if (plan.blockers.length > 0) {
        showAlert(`Não dá para apagar ${targetName} ainda: ${lines.join(' ')}`, { type: 'error' });
        return;
      }
      if (plan.alreadyPurged) {
        showAlert(lines[0] ?? 'A conta já foi apagada.', { type: 'info' });
        return;
      }
      const confirmed = await showConfirm(`Apagar a conta de ${targetName}? ${lines.join(' ')}`, {
        confirmLabel: 'Apagar conta',
        tone: 'danger',
      });
      if (!confirmed) return;
      await executeMemberRemovalPurge(requestId);
      showAlert(`Conta de ${targetName} apagada.`, { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível concluir a remoção.', { type: 'error' });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-2 mt-4">
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Aprovadas, exclusão pendente</p>
      {requests.map((r) => (
        <div key={r.id} className="bg-black/30 rounded-lg p-2 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-slate-300 truncate">{r.targetName}</p>
            <p className="text-[10px] uppercase font-bold text-amber-400">Conta suspensa, ainda no Firebase</p>
          </div>
          <button
            type="button"
            disabled={busyId === r.id}
            onClick={() => handlePurge(r.id, r.targetName)}
            className="shrink-0 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest text-white flex items-center gap-1.5"
          >
            {busyId === r.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
            Concluir remoção
          </button>
        </div>
      ))}
    </div>
  );
}
