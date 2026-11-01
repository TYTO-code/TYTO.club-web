import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { Compass, Loader2, Shield } from 'lucide-react';
import { db } from '../../services/firebase';
import { useAlertModal } from '../AlertModalProvider';
import { useCountryRoster, type CountryRosterMember } from '../../hooks/useCountryRoster';
import { grantDux, revokeDux } from '../../services/duxAppointmentService';
import { appointGuardaMember, removeGuardaMember } from '../../services/guardaPretorianaService';
import type { GuardaMember } from '../../types/guardaPretoriana';

interface AppointmentsPanelProps {
  countryCode: string;
  currentUid: string;
  currentName: string;
}

interface DuxMember {
  uid: string;
  name: string;
}

function useDuxMembers(countryCode: string) {
  const [members, setMembers] = useState<DuxMember[]>([]);
  useEffect(() => {
    if (!countryCode) {
      setMembers([]);
      return;
    }
    const q = query(collection(db, 'users'), where('countryCode', '==', countryCode), where('duxVecturium', '==', true));
    const unsubscribe = onSnapshot(q, (snap) => {
      setMembers(snap.docs.map((d) => ({ uid: d.id, name: (d.data().name as string) ?? 'Membro' })));
    });
    return () => unsubscribe();
  }, [countryCode]);
  return members;
}

function useActiveGuardaMembers(countryCode: string) {
  const [members, setMembers] = useState<GuardaMember[]>([]);
  useEffect(() => {
    if (!countryCode) {
      setMembers([]);
      return;
    }
    const q = query(collection(db, 'guarda_pretoriana_members'), where('countryCode', '==', countryCode), where('status', '==', 'active'));
    const unsubscribe = onSnapshot(q, (snap) => {
      setMembers(snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) } as GuardaMember)));
    });
    return () => unsubscribe();
  }, [countryCode]);
  return members;
}

/** Busca por nome no roster do reino, pra nomear sem exigir o UID de cor — mesmo padrão já usado
 * pela Guarda Pretoriana antes de a nomeação virar exclusiva do Rex. */
function RosterSearch({
  roster,
  exclude,
  onPick,
  disabled,
  placeholder,
}: {
  roster: CountryRosterMember[];
  exclude: Set<string>;
  onPick: (member: CountryRosterMember) => void;
  disabled: boolean;
  placeholder: string;
}) {
  const [search, setSearch] = useState('');
  const matches = search.trim() ? roster.filter((m) => !exclude.has(m.uid) && m.name.toLowerCase().includes(search.toLowerCase())) : [];

  return (
    <div className="relative">
      <input
        type="text"
        placeholder={placeholder}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        disabled={disabled}
        className="w-full bg-black/50 border border-white/10 rounded-lg text-sm text-white h-9 px-3 outline-none"
      />
      {search.trim().length > 0 && (
        <div className="absolute z-50 w-full mt-1 shadow-xl shadow-black/40 max-h-48 overflow-y-auto cmd-card">
          {matches.length === 0 ? (
            <div className="p-3 text-slate-500 text-xs">Nenhum membro encontrado.</div>
          ) : (
            matches.map((m) => (
              <button
                key={m.uid}
                type="button"
                onClick={() => {
                  onPick(m);
                  setSearch('');
                }}
                className="w-full text-left px-3 py-2 hover:bg-white/5 transition-colors text-sm text-slate-100"
              >
                {m.name} <span className="text-slate-500 font-mono text-[10px]">· {m.tier}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Nomeações do Rex (Dominatium) — Dux Vecturium (Art. VI) e Guarda Pretoriana (Art. VII). Mudança
 * institucional: antes o Dux era concedido pelo Conselho pelos cards de membros e a Guarda era
 * indicada pelo Conselho + ratificada pelo Dominatium; agora só o Rex do reino nomeia e remove os
 * dois, direto, pelo seu próprio painel.
 */
export default function AppointmentsPanel({ countryCode, currentUid, currentName }: AppointmentsPanelProps) {
  const { showAlert } = useAlertModal();
  const { roster } = useCountryRoster(countryCode);
  const duxMembers = useDuxMembers(countryCode);
  const guardaMembers = useActiveGuardaMembers(countryCode);
  const [busy, setBusy] = useState(false);

  const duxUids = new Set(duxMembers.map((m) => m.uid));
  const guardaUids = new Set(guardaMembers.map((m) => m.uid));

  async function handleGrantDux(member: CountryRosterMember) {
    setBusy(true);
    try {
      await grantDux(member.uid);
      showAlert(`${member.name} agora é Dux Vecturium.`, { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível nomear.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function handleRevokeDux(member: DuxMember) {
    setBusy(true);
    try {
      await revokeDux(member.uid);
      showAlert(`${member.name} não é mais Dux Vecturium.`, { type: 'info' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível remover.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function handleAppointGuarda(member: CountryRosterMember) {
    setBusy(true);
    try {
      await appointGuardaMember(member.uid, member.name, countryCode, currentUid, currentName);
      showAlert(`${member.name} agora integra a Guarda Pretoriana.`, { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível nomear.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveGuarda(member: GuardaMember) {
    setBusy(true);
    try {
      await removeGuardaMember(member.id, currentUid, 'Destituído pelo Rex');
      showAlert(`${member.name} foi destituído da Guarda Pretoriana.`, { type: 'info' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível destituir.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-xs text-slate-500">
        Só o Rex em exercício nomeia e remove o Dux Vecturium e a Guarda Pretoriana do reino —
        a qualquer momento, pelo painel abaixo (Carta Institucional, Art. VI e VII).
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
          <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
            <Compass className="w-4 h-4 text-amber-400" />
            Dux Vecturium
          </h4>
          <p className="text-xs text-slate-500 mb-4">Mentoria registrada, sem território (Art. VI).</p>
          <RosterSearch roster={roster} exclude={duxUids} onPick={handleGrantDux} disabled={busy} placeholder="Nomear Dux — buscar membro pelo nome..." />
          <div className="flex flex-col gap-2 mt-3">
            {duxMembers.map((m) => (
              <div key={m.uid} className="flex items-center justify-between gap-2 bg-black/30 rounded-lg p-2">
                <span className="text-xs text-slate-300">{m.name}</span>
                <button onClick={() => handleRevokeDux(m)} disabled={busy} className="text-rose-400 text-[10px] font-bold uppercase disabled:opacity-50">Remover</button>
              </div>
            ))}
            {duxMembers.length === 0 && <p className="text-xs text-slate-500 font-mono">Nenhum Dux Vecturium nomeado ainda.</p>}
          </div>
        </div>

        <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
          <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
            <Shield className="w-4 h-4 text-red-400" />
            Guarda Pretoriana
          </h4>
          <p className="text-xs text-slate-500 mb-4">Corpo técnico de cibersegurança, sem poder político (Art. VII).</p>
          <RosterSearch roster={roster} exclude={guardaUids} onPick={handleAppointGuarda} disabled={busy} placeholder="Nomear Guarda — buscar membro pelo nome..." />
          <div className="flex flex-col gap-2 mt-3">
            {guardaMembers.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-2 bg-black/30 rounded-lg p-2">
                <span className="text-xs text-slate-300">{m.name}</span>
                <button onClick={() => handleRemoveGuarda(m)} disabled={busy} className="text-rose-400 text-[10px] font-bold uppercase disabled:opacity-50">Destituir</button>
              </div>
            ))}
            {guardaMembers.length === 0 && <p className="text-xs text-slate-500 font-mono">Nenhum membro nomeado ainda.</p>}
          </div>
        </div>
      </div>
      {busy && <Loader2 className="w-4 h-4 animate-spin text-slate-500" />}
    </div>
  );
}
