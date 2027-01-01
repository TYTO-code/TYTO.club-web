import { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { Loader2, Search, Wrench } from 'lucide-react';
import { db } from '../services/firebase';
import { executeMissionPoolRepair, previewMissionPoolRepair } from '../services/missionPoolRepairService';
import {
  filterMissions,
  summarizeReport,
  type MissionPoolRepairReport,
  type OpenMissionRow,
} from '../utils/missionPoolRepair';
import { useAlertModal } from './AlertModalProvider';

/**
 * Admin: repara missão ANTIGA sem pool no Ledger ("Esta missão não tem pool de recompensa registrado no
 * Ledger"). Escolhe a missão, simula (só lê) e, se for possível, repara com confirmação. Quem decide e grava
 * é a `TYTO.club-API`; as Ð saem do criador da missão, nunca são emitidas.
 */
export default function MissionPoolRepairPanel() {
  const { showAlert, showConfirm } = useAlertModal();
  const [rows, setRows] = useState<OpenMissionRow[] | null>(null);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<MissionPoolRepairReport | null>(null);

  useEffect(() => {
    let alive = true;
    getDocs(query(collection(db, 'missions'), where('status', '==', 'open')))
      .then((snap) => {
        if (!alive) return;
        setRows(
          snap.docs.map((d) => ({
            id: d.id,
            title: String(d.get('title') ?? d.id),
            rewardDracmas: Number(d.get('rewardDracmas') ?? 0),
            rewardXp: Number(d.get('rewardXp') ?? 0),
          }))
        );
      })
      .catch(() => alive && setRows([]));
    return () => {
      alive = false;
    };
  }, []);

  async function simulate(id: string) {
    setBusy(true);
    setReport(null);
    try {
      setReport(await previewMissionPoolRepair(id));
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível simular.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function repair() {
    if (!report) return;
    const confirmed = await showConfirm(
      `Reparar "${report.title}"? ${report.rewardDracmas} Ð saem da carteira do criador e vão para o pool da missão no Ledger (sem emissão).`,
      { confirmLabel: 'Reparar pool', tone: 'danger' }
    );
    if (!confirmed) return;
    setBusy(true);
    try {
      await executeMissionPoolRepair(report.missionId);
      showAlert('Pool reparado. A missão já pode pagar.', { type: 'success' });
      setReport(await previewMissionPoolRepair(report.missionId));
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível reparar.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  const visible = rows ? filterMissions(rows, search).slice(0, 20) : [];

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs text-slate-400">
        Para missão antiga que dá "não tem pool de recompensa registrado no Ledger". Escolha a missão e simule antes de reparar.
      </p>

      <label className="flex items-center gap-2 bg-black/30 border border-white/10 rounded-lg px-3 py-2">
        <Search className="w-4 h-4 text-slate-500" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar missão aberta pelo título"
          className="bg-transparent outline-none text-sm text-slate-200 w-full"
        />
      </label>

      {rows === null && <Loader2 className="w-4 h-4 animate-spin text-slate-500" />}
      {rows !== null && visible.length === 0 && <p className="text-xs text-slate-500">Nenhuma missão aberta encontrada.</p>}

      <div className="flex flex-col gap-2">
        {visible.map((m) => (
          <button
            key={m.id}
            type="button"
            disabled={busy}
            onClick={() => simulate(m.id)}
            className="text-left bg-black/30 hover:bg-black/50 disabled:opacity-50 rounded-lg p-3 flex items-center justify-between gap-3"
          >
            <span className="text-sm text-slate-200 truncate">{m.title}</span>
            <span className="shrink-0 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {m.rewardDracmas} Ð · {m.rewardXp} XP
            </span>
          </button>
        ))}
      </div>

      {report && (
        <div className="bg-black/40 border border-white/10 rounded-lg p-3 flex flex-col gap-2">
          <p className="text-sm font-bold text-slate-100">{report.title}</p>
          {summarizeReport(report).map((line) => (
            <p key={line} className="text-xs text-slate-300">{line}</p>
          ))}
          {report.problems.map((problem) => (
            <p key={problem} className="text-xs font-bold text-amber-400">{problem}</p>
          ))}
          {report.canRepair && (
            <button
              type="button"
              disabled={busy}
              onClick={repair}
              className="self-start mt-1 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest text-white flex items-center gap-1.5"
            >
              {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wrench className="w-3 h-3" />}
              Reparar pool
            </button>
          )}
        </div>
      )}
    </div>
  );
}
