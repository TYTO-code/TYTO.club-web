import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { Shield, Loader2 } from 'lucide-react';
import { db } from '../../services/firebase';
import {
  approveGuardaRequest,
  denyGuardaRequest,
  nominateGuardaMember,
  ratifyGuardaMember,
  removeGuardaMember,
  requestGuardaAction,
  resolveGuardaRequest,
} from '../../services/guardaPretorianaService';
import { useAlertModal } from '../AlertModalProvider';
import { useCountryRoster } from '../../hooks/useCountryRoster';
import type { GuardaMember, GuardaRequest, GuardaRequestKind } from '../../types/guardaPretoriana';

interface GuardaPretorianaPanelProps {
  countryCode: string;
  currentUid: string;
  currentName: string;
}

function useCollectionByCountry<T>(name: string, countryCode: string) {
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    const unsubscribe = onSnapshot(query(collection(db, name), where('countryCode', '==', countryCode)), (snap) => {
      setItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) } as T)));
    });
    return () => unsubscribe();
  }, [name, countryCode]);
  return items;
}

const STATUS_LABEL: Record<string, string> = {
  pending_approval: 'Aguardando aprovação',
  denied: 'Negado',
  in_progress: 'Em andamento',
  resolved: 'Resolvido',
};

export default function GuardaPretorianaPanel({ countryCode, currentUid, currentName }: GuardaPretorianaPanelProps) {
  const { showAlert } = useAlertModal();
  const members = useCollectionByCountry<GuardaMember>('guarda_pretoriana_members', countryCode).filter((m) => m.status !== 'removed');
  const requests = useCollectionByCountry<GuardaRequest>('guarda_requests', countryCode);
  const { roster } = useCountryRoster(countryCode);

  const activeMemberUids = new Set(members.map((m) => m.uid));
  const [nomineeUid, setNomineeUid] = useState('');
  const [nomineeName, setNomineeName] = useState('');
  const [nomineeSearch, setNomineeSearch] = useState('');
  const nomineeMatches = nomineeSearch.trim()
    ? roster.filter((m) => !activeMemberUids.has(m.uid) && m.name.toLowerCase().includes(nomineeSearch.toLowerCase()))
    : [];
  const [requestKind, setRequestKind] = useState<GuardaRequestKind>('solicitacao_padrao');
  const [requestScope, setRequestScope] = useState('');
  const [busy, setBusy] = useState(false);
  const [resolveNote, setResolveNote] = useState<Record<string, { actions: string; result: string; cost: string }>>({});

  async function handleNominate(event: React.FormEvent) {
    event.preventDefault();
    if (!nomineeUid.trim() || !nomineeName.trim()) return;
    setBusy(true);
    try {
      await nominateGuardaMember(nomineeUid.trim(), nomineeName.trim(), countryCode, currentUid, currentName);
      setNomineeUid('');
      setNomineeName('');
      setNomineeSearch('');
      showAlert('Indicado — aguardando ratificação do Dominatium.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível indicar.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function handleRequest(event: React.FormEvent) {
    event.preventDefault();
    if (!requestScope.trim()) return;
    setBusy(true);
    try {
      await requestGuardaAction({ kind: requestKind, countryCode, requestedByUid: currentUid, requestedByName: currentName, scope: requestScope });
      setRequestScope('');
      showAlert('Pedido registrado.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível abrir o pedido.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <Shield className="w-4 h-4 text-red-400" />
        Guarda Pretoriana
      </h4>
      <p className="text-xs text-slate-500 mb-4">
        Corpo técnico de cibersegurança — sem poder político (Art. VII;{' '}
        <span className="font-mono">docs/GUARDA_PRETORIANA.md</span>).
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-black/20 border border-white/5 rounded-lg p-4">
          <p className="text-xs font-bold text-slate-300 mb-2">Composição</p>
          <form onSubmit={handleNominate} className="flex flex-col gap-2 mb-3">
            <div className="relative">
              <input
                type="text"
                placeholder="Buscar membro pelo nome..."
                value={nomineeSearch}
                onChange={(e) => {
                  setNomineeSearch(e.target.value);
                  setNomineeUid('');
                  setNomineeName('');
                }}
                disabled={busy}
                className="w-full bg-black/50 border border-white/10 rounded-lg text-sm text-white h-9 px-3 outline-none"
              />
              {nomineeSearch.trim().length > 0 && !nomineeUid && (
                <div className="absolute z-50 w-full mt-1 bg-slate-900 border border-white/10 rounded-lg shadow-xl shadow-black/40 max-h-48 overflow-y-auto">
                  {nomineeMatches.length === 0 ? (
                    <div className="p-3 text-slate-500 text-xs">Nenhum membro encontrado.</div>
                  ) : (
                    nomineeMatches.map((m) => (
                      <button
                        key={m.uid}
                        type="button"
                        onClick={() => {
                          setNomineeUid(m.uid);
                          setNomineeName(m.name);
                          setNomineeSearch(m.name);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-white/5 transition-colors text-sm text-slate-100"
                      >
                        {m.name}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
            <button type="submit" disabled={busy || !nomineeUid} className="bg-red-600 hover:bg-red-500 disabled:opacity-50 h-9 rounded-lg font-bold uppercase tracking-widest text-white text-[10px]">Indicar</button>
          </form>
          <div className="flex flex-col gap-2">
            {members.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-2 bg-black/30 rounded-lg p-2">
                <span className="text-xs text-slate-300">{m.name}</span>
                <div className="flex items-center gap-2">
                  <span className={`text-[9px] uppercase font-bold ${m.status === 'active' ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {m.status === 'active' ? 'Ativo' : 'Aguardando ratificação'}
                  </span>
                  {m.status === 'pending_ratification' && (
                    <button onClick={() => ratifyGuardaMember(m.id, currentUid).then(() => showAlert('Ratificado.', { type: 'success' }))} className="text-emerald-400 text-[10px] font-bold uppercase">Ratificar</button>
                  )}
                  <button onClick={() => removeGuardaMember(m.id, currentUid, 'Destituído pelo Conselho').then(() => showAlert('Removido.', { type: 'info' }))} className="text-rose-400 text-[10px] font-bold uppercase">Destituir</button>
                </div>
              </div>
            ))}
            {members.length === 0 && <p className="text-xs text-slate-500 font-mono">Nenhum membro indicado ainda.</p>}
          </div>
        </div>

        <div className="bg-black/20 border border-white/5 rounded-lg p-4">
          <p className="text-xs font-bold text-slate-300 mb-2">Acionamento</p>
          <form onSubmit={handleRequest} className="flex flex-col gap-2 mb-3">
            <select value={requestKind} onChange={(e) => setRequestKind(e.target.value as GuardaRequestKind)} disabled={busy} className="bg-black/50 border border-white/10 rounded-lg text-sm text-slate-200 h-9 px-3 outline-none cursor-pointer">
              <option value="solicitacao_padrao">Solicitação padrão (exige aprovação)</option>
              <option value="incidente_ativo">Incidente ativo (contenção imediata)</option>
            </select>
            <input type="text" placeholder="Escopo — o quê e por quê" value={requestScope} onChange={(e) => setRequestScope(e.target.value)} disabled={busy} className="bg-black/50 border border-white/10 rounded-lg text-sm text-white h-9 px-3 outline-none" />
            <button type="submit" disabled={busy} className="bg-red-600 hover:bg-red-500 disabled:opacity-50 h-9 rounded-lg font-bold uppercase tracking-widest text-white text-[10px]">Registrar pedido</button>
          </form>
          <div className="flex flex-col gap-2">
            {requests.map((r) => (
              <div key={r.id} className="bg-black/30 rounded-lg p-2">
                <p className="text-xs text-slate-300 mb-1">{r.scope}</p>
                <p className="text-[9px] uppercase font-bold text-slate-500 mb-2">{STATUS_LABEL[r.status]}</p>
                {r.status === 'pending_approval' && (
                  <div className="flex gap-1">
                    <button onClick={() => approveGuardaRequest(r.id, currentUid)} className="flex-1 bg-emerald-600 hover:bg-emerald-500 py-1 rounded text-[9px] font-bold uppercase text-white">Aprovar</button>
                    <button onClick={() => denyGuardaRequest(r.id, currentUid, 'Negado pelo Conselho')} className="flex-1 bg-black/40 border border-white/10 py-1 rounded text-[9px] font-bold uppercase text-slate-300">Negar</button>
                  </div>
                )}
                {r.status === 'in_progress' && (
                  <div className="flex flex-col gap-1">
                    <input type="text" placeholder="Ações tomadas" value={resolveNote[r.id]?.actions ?? ''} onChange={(e) => setResolveNote((prev) => ({ ...prev, [r.id]: { actions: e.target.value, result: prev[r.id]?.result ?? '', cost: prev[r.id]?.cost ?? '' } }))} className="bg-black/50 border border-white/10 rounded text-xs text-white h-7 px-2 outline-none" />
                    <input type="text" placeholder="Resultado" value={resolveNote[r.id]?.result ?? ''} onChange={(e) => setResolveNote((prev) => ({ ...prev, [r.id]: { actions: prev[r.id]?.actions ?? '', result: e.target.value, cost: prev[r.id]?.cost ?? '' } }))} className="bg-black/50 border border-white/10 rounded text-xs text-white h-7 px-2 outline-none" />
                    <input type="number" min="0" step="1" placeholder="Custo em Dracmas (opcional — debita o Pote Régio)" value={resolveNote[r.id]?.cost ?? ''} onChange={(e) => setResolveNote((prev) => ({ ...prev, [r.id]: { actions: prev[r.id]?.actions ?? '', result: prev[r.id]?.result ?? '', cost: e.target.value } }))} className="bg-black/50 border border-white/10 rounded text-xs text-white h-7 px-2 outline-none" />
                    <button
                      onClick={() => {
                        const cost = resolveNote[r.id]?.cost ? Number(resolveNote[r.id].cost) : undefined;
                        resolveGuardaRequest(r.id, currentUid, resolveNote[r.id]?.actions ?? '', resolveNote[r.id]?.result ?? '', cost)
                          .then(() => showAlert('Registrado.', { type: 'success' }))
                          .catch((error) => showAlert(error instanceof Error ? error.message : 'Não foi possível registrar.', { type: 'error' }));
                      }}
                      className="bg-emerald-600 hover:bg-emerald-500 py-1 rounded text-[9px] font-bold uppercase text-white"
                    >
                      Registrar resolução
                    </button>
                  </div>
                )}
              </div>
            ))}
            {requests.length === 0 && <p className="text-xs text-slate-500 font-mono">Nenhum pedido ainda.</p>}
          </div>
        </div>
      </div>
      {busy && <Loader2 className="w-4 h-4 animate-spin text-slate-500 mt-3" />}
    </div>
  );
}
