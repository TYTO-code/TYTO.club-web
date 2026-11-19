import { useState } from 'react';
import { Landmark, Loader2 } from 'lucide-react';
import { auth } from '../../services/firebase';
import { useReinoStatus } from '../../hooks/useReinoStatus';
import { assignMetropole } from '../../services/reinoService';
import { useCountryOptions } from '../../hooks/useCountryOptions';
import { useAlertModal } from '../AlertModalProvider';

/**
 * Designação de Metrópole (`docs/COLONIAS_E_METROPOLES.md` Art. 2º) — vive no AdminPanel, não
 * no Painel do Conselheiro: por definição, uma Colônia não tem Conselho Régio próprio (Art.
 * 1º §1º), então ninguém chegaria a essa ação de lá. Mesmo motivo de `VacanciaTotalPanel.tsx`.
 */
export default function MetropoleAssignmentPanel() {
  const COUNTRY_OPTIONS = useCountryOptions();
  const { showAlert } = useAlertModal();
  const { statuses: reinoStatuses, loading } = useReinoStatus();
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [assigningCode, setAssigningCode] = useState<string | null>(null);

  const pending = Object.values(reinoStatuses).filter((status) => status.needsMetropoleAssignment);

  if (loading || pending.length === 0) return null;

  async function handleAssign(coloniaCode: string) {
    if (!auth.currentUser) return;
    const metropoleCode = selected[coloniaCode];
    if (!metropoleCode) {
      showAlert('Escolha a Metrópole antes de designar.', { type: 'warning' });
      return;
    }

    setAssigningCode(coloniaCode);
    try {
      await assignMetropole(coloniaCode, metropoleCode, auth.currentUser.uid);
      showAlert('Metrópole designada.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível designar a Metrópole.', { type: 'error' });
    } finally {
      setAssigningCode(null);
    }
  }

  return (
    <div className="bg-amber-500/[0.04] border border-amber-500/20 rounded-lg p-4">
      <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
        <Landmark className="w-4 h-4 text-amber-400" />
        Designação de Metrópole (Art. 2º)
      </h4>
      <p className="text-xs text-slate-500 mb-3">
        Reinos com menos de 10 membros ativos são Colônias e precisam de uma Metrópole designada
        manualmente - o código não tem como derivar automaticamente a origem do membro fundador.
        A designação é permanente.
      </p>

      {pending.map((status) => (
        <div key={status.countryCode} className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 mb-2 last:mb-0 cmd-card">
          <p className="text-sm text-slate-200 flex-1">
            {COUNTRY_OPTIONS.find((o) => o.code === status.countryCode)?.label ?? status.countryCode}
            {' - '}
            <span className="font-mono text-slate-400">{status.activeMemberCount} membro(s) ativo(s)</span>
          </p>
          <select
            value={selected[status.countryCode] ?? ''}
            onChange={(e) => setSelected((prev) => ({ ...prev, [status.countryCode]: e.target.value }))}
            disabled={assigningCode === status.countryCode}
            className="bg-black/50 border border-white/10 focus:border-amber-500/50 rounded-lg text-sm text-slate-200 h-10 px-3 outline-none transition-all cursor-pointer disabled:opacity-50"
          >
            <option value="">Selecione a Metrópole...</option>
            {COUNTRY_OPTIONS.filter((o) => o.code !== 'GLOBAL' && o.code !== status.countryCode).map((option) => (
              <option key={option.code} value={option.code}>{option.label}</option>
            ))}
          </select>
          <button
            type="button"
            disabled={assigningCode === status.countryCode}
            onClick={() => handleAssign(status.countryCode)}
            className="bg-amber-600 hover:bg-amber-500 disabled:opacity-50 px-4 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-[10px] transition-colors shrink-0"
          >
            {assigningCode === status.countryCode ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Designar Metrópole'}
          </button>
        </div>
      ))}
    </div>
  );
}
