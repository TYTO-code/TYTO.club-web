import { useState } from 'react';
import { Ban, Loader2 } from 'lucide-react';
import { useRemovalTargets } from '../../hooks/useRemovalTargets';
import { decidingCountry, type RemovalTarget } from '../../utils/memberRemoval';
import { useOpenMemberRemovalRequests } from '../../hooks/useMemberRemovalRequests';
import { requestMemberRemoval } from '../../services/memberRemovalService';
import PendingPurgeList from '../council/PendingPurgeList';
import { useAlertModal } from '../AlertModalProvider';

interface MemberRemovalRequestPanelProps {
  countryCode: string;
  currentUid: string;
  currentName: string;
}

/**
 * O Rex propõe a remoção de uma conta do próprio reino ou de uma Colônia que ele administra — só propõe; quem decide é o Conselho, por
 * maioria do roster inteiro, no painel do Conselheiro (`MemberRemovalVotingPanel.tsx`). Aprovada, a
 * conta é suspensa e apagada pela `TYTO.club-API`; se a exclusão não concluir, `PendingPurgeList`
 * mostra "Concluir remoção" aqui e no painel do Conselheiro.
 */
export default function MemberRemovalRequestPanel({ countryCode, currentUid, currentName }: MemberRemovalRequestPanelProps) {
  const { showAlert, showConfirm } = useAlertModal();
  const roster = useRemovalTargets(countryCode);
  const { requests } = useOpenMemberRemovalRequests();
  const countryRequests = requests.filter((r) => decidingCountry(r) === countryCode);
  const pendingUids = new Set(countryRequests.map((r) => r.targetUid));

  const [target, setTarget] = useState<RemovalTarget | null>(null);
  const [search, setSearch] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const matches = search.trim() && !target
    ? roster.filter((m) => m.uid !== currentUid && !pendingUids.has(m.uid) && m.name.toLowerCase().includes(search.toLowerCase()))
    : [];

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!target || !reason.trim()) {
      showAlert('Escolha o alvo e escreva a justificativa.', { type: 'warning' });
      return;
    }
    const confirmed = await showConfirm(
      `Propor a remoção da conta de ${target.name}? O Conselho vai decidir por votação — você só está propondo.`,
      { confirmLabel: 'Propor remoção', tone: 'danger' }
    );
    if (!confirmed) return;

    setBusy(true);
    try {
      await requestMemberRemoval({ targetUid: target.uid, targetName: target.name, countryCode, reason, requestedByUid: currentUid, requestedByName: currentName });
      setTarget(null);
      setSearch('');
      setReason('');
      showAlert('Solicitação enviada ao Conselho.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível propor a remoção.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <Ban className="w-4 h-4 text-rose-400" />
        Remoção de Conta
      </h4>
      <p className="text-xs text-slate-500 mb-4">
        O Rex propõe; o Conselho decide por maioria (vota em "Conselho" no painel do Conselheiro).
        Sem a decisão do Conselho, nada muda na conta.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-2">
        <div className="relative">
          <input
            type="text"
            placeholder="Buscar membro pelo nome..."
            value={target ? target.name : search}
            onChange={(e) => {
              setSearch(e.target.value);
              setTarget(null);
            }}
            disabled={busy}
            className="w-full bg-black/50 border border-white/10 rounded-lg text-sm text-white h-9 px-3 outline-none"
          />
          {search.trim().length > 0 && !target && (
            <div className="absolute z-50 w-full mt-1 shadow-xl shadow-black/40 max-h-48 overflow-y-auto cmd-card">
              {matches.length === 0 ? (
                <div className="p-3 text-slate-500 text-xs">Nenhum membro encontrado.</div>
              ) : (
                matches.map((m) => (
                  <button
                    key={m.uid}
                    type="button"
                    onClick={() => {
                      setTarget(m);
                      setSearch(m.name);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-white/5 transition-colors text-sm text-slate-100"
                  >
                    {m.name} <span className="text-slate-500 font-mono text-[10px]">· {m.tier}{m.countryCode !== countryCode && ` · Colônia ${m.countryCode}`}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
        <textarea
          placeholder="Justificativa — por que esta conta deveria ser removida"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          disabled={busy}
          className="bg-black/50 border border-white/10 rounded-lg text-sm text-white px-3 py-2 outline-none resize-none h-16"
        />
        <button
          type="submit"
          disabled={busy || !target || !reason.trim()}
          className="self-start bg-rose-600 hover:bg-rose-500 disabled:opacity-50 px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest text-white flex items-center gap-2"
        >
          {busy && <Loader2 className="w-3 h-3 animate-spin" />}
          Propor remoção ao Conselho
        </button>
      </form>

      {countryRequests.length > 0 && (
        <div className="flex flex-col gap-2 mt-4">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Solicitações em votação</p>
          {countryRequests.map((r) => (
            <div key={r.id} className="bg-black/30 rounded-lg p-2">
              <p className="text-xs text-slate-300">{r.targetName}</p>
              <p className="text-[10px] uppercase font-bold text-amber-400">
                {Object.keys(r.votes ?? {}).length} / {r.eligibleVoterUids.length} votaram
              </p>
            </div>
          ))}
        </div>
      )}

      <PendingPurgeList countryCode={countryCode} />
    </div>
  );
}
