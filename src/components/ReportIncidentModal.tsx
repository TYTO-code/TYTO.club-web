import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, X } from 'lucide-react';
import { requestGuardaAction } from '../services/guardaPretorianaService';
import { useAlertModal } from './AlertModalProvider';
import type { GuardaRequestKind } from '../types/guardaPretoriana';

interface ReportIncidentModalProps {
  isOpen: boolean;
  onClose: () => void;
  countryCode?: string;
  currentUid: string;
  currentName: string;
}

/**
 * Ponto de entrada amplo pro Art. 4º §1º de `docs/GUARDA_PRETORIANA.md` — "qualquer projeto,
 * empresa ou comunidade... pode reportar... sem depender de aprovação prévia" pra incidente ativo.
 * As regras do Firestore já permitem isso; faltava um botão fora do Painel do Conselheiro.
 */
export default function ReportIncidentModal({ isOpen, onClose, countryCode, currentUid, currentName }: ReportIncidentModalProps) {
  const { showAlert } = useAlertModal();
  const [mounted, setMounted] = useState(false);
  const [kind, setKind] = useState<GuardaRequestKind>('incidente_ativo');
  const [scope, setScope] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => setMounted(true), []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!scope.trim()) {
      showAlert('Descreva o que está acontecendo.', { type: 'warning' });
      return;
    }
    if (!countryCode) {
      showAlert('Seu perfil não tem um país definido - não é possível reportar.', { type: 'error' });
      return;
    }
    setBusy(true);
    try {
      await requestGuardaAction({ kind, countryCode, requestedByUid: currentUid, requestedByName: currentName, scope });
      setScope('');
      showAlert(kind === 'incidente_ativo' ? 'Reportado - a Guarda Pretoriana foi acionada imediatamente.' : 'Pedido registrado, aguardando aprovação.', { type: 'success' });
      onClose();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível registrar o pedido.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="bg-[#111113]/95 border border-white/10 p-6 rounded-2xl w-full max-w-md shadow-2xl font-sans text-slate-200 relative"
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-white font-bold tracking-tight text-lg flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-400" />
            Reportar incidente
          </h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-white/5 transition-colors">
            <X className="h-5 w-5 text-slate-400 hover:text-white" />
          </button>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          Guarda Pretoriana - corpo técnico de cibersegurança. Um incidente ativo aciona contenção
          imediata, sem precisar de aprovação prévia.
        </p>

        <div className="flex flex-col gap-3">
          <select value={kind} onChange={(e) => setKind(e.target.value as GuardaRequestKind)} disabled={busy} className="bg-black/50 border border-white/10 rounded-lg text-sm text-slate-200 h-10 px-3 outline-none cursor-pointer disabled:opacity-50">
            <option value="incidente_ativo">Incidente ativo (contenção imediata)</option>
            <option value="solicitacao_padrao">Solicitação padrão (exige aprovação)</option>
          </select>
          <textarea
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            placeholder="O que está acontecendo - o quê e por quê"
            rows={4}
            disabled={busy}
            className="bg-black/50 border border-white/10 rounded-lg text-sm text-white p-3 outline-none disabled:opacity-50"
          />
          <button type="submit" disabled={busy} className="bg-red-600 hover:bg-red-500 disabled:opacity-50 h-10 rounded-lg font-bold uppercase tracking-widest text-white text-xs">
            {busy ? 'Enviando...' : 'Reportar'}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}
