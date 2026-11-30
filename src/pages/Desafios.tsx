import { useCallback, useEffect, useMemo, useState } from 'react';
import { Gavel, Plus, Scale } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import { useAlertModal } from '../components/AlertModalProvider';
import { formatDracmas } from '../utils/dracmas';
import {
  CHALLENGE_STATUS_LABELS,
  leaderOf,
  opponentProjectCandidates,
  projectsLedBy,
  toDateInput,
} from '../utils/challenges';
import {
  acceptChallenge,
  approveChallenge,
  cancelChallenge,
  contestChallenge,
  declineChallenge,
  finalizeChallenge,
  forfeitChallenge,
  listCouncilChallenges,
  listMyChallenges,
  proposeChallenge,
  publishChallengeResult,
  rejectChallenge,
  resolveChallenge,
  type Challenge,
} from '../services/challengeService';
import { getProjects, type ProjectStatsWithId } from '../services/projectService';
import type { UserProfile } from '../types/userProfile';

interface DesafiosPageProps {
  userData: UserProfile | null;
}

const inputClass =
  'w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500/50';
const labelClass = 'text-[10px] font-bold uppercase tracking-widest text-slate-400';
const buttonClass =
  'flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg font-bold uppercase tracking-widest text-[10px] transition-colors disabled:opacity-50';
const ghostButton = `${buttonClass} bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200`;

export default function DesafiosPage({ userData }: DesafiosPageProps) {
  const { showAlert, showConfirm } = useAlertModal();
  const uid = userData?.uid || (typeof userData?.id === 'string' ? userData.id : '');
  const isAdmin = userData?.admin === true;

  const [mine, setMine] = useState<Challenge[]>([]);
  const [council, setCouncil] = useState<Challenge[]>([]);
  const [projects, setProjects] = useState<ProjectStatsWithId[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [contestingId, setContestingId] = useState<string | null>(null);
  const [contestReason, setContestReason] = useState('');
  const [note, setNote] = useState('');

  const today = useMemo(() => new Date(), []);
  const [form, setForm] = useState({
    proposerProjectId: '',
    opponentProjectId: '',
    objective: '',
    windowStart: toDateInput(today),
    windowEnd: '',
    minMissions: '3',
    wagerAmount: '',
    contestHours: '72',
    prizeAmount: '',
    prizeCurrency: 'BRL',
    prizeSource: '',
  });
  const setField = (key: keyof typeof form, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const myProjects = useMemo(() => projectsLedBy(projects, uid), [projects, uid]);
  const opponentProjects = useMemo(() => opponentProjectCandidates(projects, uid), [projects, uid]);

  const applyAll = useCallback(
    (result: Promise<[Challenge[], Challenge[]]>, isCancelled: () => boolean = () => false) =>
      result
        .then(([own, queue]) => {
          if (isCancelled()) return;
          setMine(own);
          setCouncil(queue);
        })
        .catch((error) => {
          if (isCancelled()) return;
          showAlert(error instanceof Error ? error.message : 'Não foi possível carregar os desafios.', { type: 'error' });
        })
        .finally(() => {
          if (!isCancelled()) setLoading(false);
        }),
    [showAlert]
  );

  const fetchAll = useCallback(
    () => Promise.all([listMyChallenges(), isAdmin ? listCouncilChallenges() : Promise.resolve<Challenge[]>([])]),
    [isAdmin]
  );

  const load = useCallback(() => applyAll(fetchAll()), [applyAll, fetchAll]);

  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    void applyAll(fetchAll(), () => cancelled);
    getProjects().then((list) => { if (!cancelled) setProjects(list); }).catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [uid, applyAll, fetchAll]);

  const run = async (id: string, action: () => Promise<unknown>, success: string) => {
    setBusyId(id);
    try {
      await action();
      showAlert(success, { type: 'success' });
      await load();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível concluir a ação.', { type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const handlePropose = async () => {
    const opponentProject = projects.find((project) => project.id === form.opponentProjectId);
    const opponentId = leaderOf(opponentProject?.members);
    if (!opponentId) {
      showAlert('Escolha o projeto do adversário.', { type: 'error' });
      return;
    }
    const prizeAmount = Number(form.prizeAmount);
    await run(
      'new',
      () =>
        proposeChallenge({
          opponentId,
          proposerProjectId: form.proposerProjectId,
          opponentProjectId: form.opponentProjectId,
          objective: form.objective,
          indicator: 'missions_closed',
          windowStart: form.windowStart,
          windowEnd: form.windowEnd,
          minMissions: Number(form.minMissions),
          wagerAmount: Number(form.wagerAmount),
          contestHours: Number(form.contestHours),
          prizeCash:
            prizeAmount > 0
              ? { amount: prizeAmount, currency: form.prizeCurrency, source: form.prizeSource }
              : null,
        }),
      'Desafio enviado. O adversário precisa aceitar os termos.'
    );
    setShowForm(false);
  };

  const nameOf = (c: Challenge, id?: string | null) =>
    !id ? '—' : id === c.proposerId ? c.proposerName : c.opponentName;

  const askAndRun = async (c: Challenge, question: string, action: () => Promise<unknown>, success: string, confirmLabel: string) => {
    if (await showConfirm(question, { confirmLabel })) await run(c.id, action, success);
  };

  const renderParty = (c: Challenge) => {
    const busy = busyId === c.id;
    const isProposer = c.proposerId === uid;
    const isOpponent = c.opponentId === uid;

    if (c.status === 'proposed' && isOpponent) {
      return (
        <div className="flex gap-2">
          <button type="button" disabled={busy} onClick={() => void run(c.id, () => acceptChallenge(c.id), 'Termos aceitos. Agora o Conselho analisa.')} className={`${buttonClass} bg-emerald-600 hover:bg-emerald-500 text-white`}>Aceitar termos</button>
          <button type="button" disabled={busy} onClick={() => void run(c.id, () => declineChallenge(c.id), 'Desafio recusado.')} className={ghostButton}>Recusar</button>
        </div>
      );
    }
    if ((c.status === 'proposed' || c.status === 'awaiting_council') && isProposer) {
      return <button type="button" disabled={busy} onClick={() => void run(c.id, () => cancelChallenge(c.id), 'Desafio cancelado.')} className={ghostButton}>Cancelar</button>;
    }
    if (c.status === 'active' && (isProposer || isOpponent)) {
      return (
        <button type="button" disabled={busy} onClick={() => void askAndRun(c, 'Desistir entrega a vitória ao adversário. Continuar?', () => forfeitChallenge(c.id), 'Você desistiu do desafio.', 'Desistir')} className={ghostButton}>Desistir</button>
      );
    }
    if (c.status === 'result_published' && (isProposer || isOpponent)) {
      if (contestingId === c.id) {
        return (
          <div className="flex flex-col gap-2 w-full sm:w-72">
            <textarea value={contestReason} onChange={(e) => setContestReason(e.target.value)} rows={2} placeholder="Por que o resultado está errado?" className={inputClass} />
            <div className="flex gap-2">
              <button type="button" disabled={busy} onClick={() => void run(c.id, async () => { await contestChallenge(c.id, contestReason); setContestingId(null); setContestReason(''); }, 'Resultado contestado. O Conselho vai analisar.')} className={`${buttonClass} bg-rose-600 hover:bg-rose-500 text-white flex-1`}>Enviar contestação</button>
              <button type="button" onClick={() => setContestingId(null)} className={ghostButton}>Voltar</button>
            </div>
          </div>
        );
      }
      return <button type="button" disabled={busy} onClick={() => setContestingId(c.id)} className={ghostButton}>Contestar</button>;
    }
    return null;
  };

  const renderCouncil = (c: Challenge) => {
    const busy = busyId === c.id;
    const ended = new Date(`${c.windowEnd}T00:00:00`).getTime() <= today.getTime();
    if (c.status === 'awaiting_council') {
      return (
        <div className="flex gap-2">
          <button type="button" disabled={busy} onClick={() => void askAndRun(c, 'Aprovar reserva os Dracmas das duas partes e congela o ponto de partida. Aprovar?', () => approveChallenge(c.id, note), 'Desafio aprovado e Dracmas reservados.', 'Aprovar')} className={`${buttonClass} bg-emerald-600 hover:bg-emerald-500 text-white`}>Aprovar</button>
          <button type="button" disabled={busy} onClick={() => void run(c.id, () => rejectChallenge(c.id, note), 'Desafio recusado.')} className={`${buttonClass} bg-rose-600 hover:bg-rose-500 text-white`}>Recusar</button>
        </div>
      );
    }
    if (c.status === 'active') {
      return <button type="button" disabled={busy || !ended} title={ended ? '' : 'A janela ainda não terminou'} onClick={() => void run(c.id, () => publishChallengeResult(c.id), 'Resultado publicado.')} className={`${buttonClass} bg-cyan-600 hover:bg-cyan-500 text-white`}>Publicar resultado</button>;
    }
    if (c.status === 'result_published') {
      return <button type="button" disabled={busy} onClick={() => void askAndRun(c, 'Encerrar e pagar o vencedor (ou devolver os Dracmas)?', () => finalizeChallenge(c.id), 'Desafio concluído.', 'Encerrar')} className={`${buttonClass} bg-violet-600 hover:bg-violet-500 text-white`}>Encerrar e pagar</button>;
    }
    if (c.status === 'contested') {
      return (
        <div className="flex flex-wrap gap-2">
          {[c.proposerId, c.opponentId].map((id) => (
            <button key={id} type="button" disabled={busy} onClick={() => void run(c.id, () => resolveChallenge(c.id, id, note), 'Contestação resolvida.')} className={`${buttonClass} bg-rose-600 hover:bg-rose-500 text-white`}>{nameOf(c, id)} venceu</button>
          ))}
          <button type="button" disabled={busy} onClick={() => void run(c.id, () => resolveChallenge(c.id, null, note), 'Dracmas devolvidos.')} className={ghostButton}>Sem vencedor</button>
        </div>
      );
    }
    return null;
  };

  const renderChallenge = (c: Challenge, actions: React.ReactNode) => (
    <div key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cmd-card">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <p className="text-sm font-bold text-white">{c.proposerName} ({c.proposerProjectTitle}) vs. {c.opponentName} ({c.opponentProjectTitle})</p>
          <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border bg-cyan-500/10 text-cyan-400 border-cyan-500/20">{CHALLENGE_STATUS_LABELS[c.status]}</span>
        </div>
        <p className="text-xs text-slate-300">{c.objective}</p>
        <p className="text-xs text-slate-400 mt-1">
          {c.windowStart} a {c.windowEnd} · aposta {formatDracmas(c.wagerAmount)} · piso {c.minMissions} missões
          {c.prizeCash ? ` · prêmio ${c.prizeCash.amount} ${c.prizeCash.currency} (${c.prizeCash.source})` : ''}
        </p>
        {c.result && (
          <p className="text-xs text-violet-300 mt-1">
            {c.proposerName}: {c.result.proposer.count} missões (×{c.result.proposer.ratio.toFixed(2)}) · {c.opponentName}: {c.result.opponent.count} missões (×{c.result.opponent.ratio.toFixed(2)}) · {c.result.reason}
          </p>
        )}
        {c.winnerId && <p className="text-xs text-emerald-400 mt-1">Vencedor(a): {nameOf(c, c.winnerId)}</p>}
        {c.contestReason && <p className="text-xs text-rose-300 mt-1">Contestação: {c.contestReason}</p>}
        {c.councilNote && <p className="text-xs text-slate-500 mt-1">Conselho: {c.councilNote}</p>}
      </div>
      {actions}
    </div>
  );

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-cyan-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20" />
      <Navbars />
      <main className="container mx-auto px-4 py-12">
        <div className="w-full max-w-3xl mx-auto">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-3">
              <Scale className="w-7 h-7 text-violet-400" />
              <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">Desafios</h1>
            </div>
            {myProjects.length > 0 && (
              <button type="button" onClick={() => setShowForm((v) => !v)} className={`${buttonClass} bg-violet-600 hover:bg-violet-500 text-white px-4 py-2`}>
                <Plus className="w-3.5 h-3.5" /> Propor desafio
              </button>
            )}
          </div>
          <p className="text-sm text-slate-500 mb-8">
            Aposta de Dracmas entre dois líderes, com termos escritos antes. O adversário aceita, o Conselho aprova e reserva os Dracmas, e depois da janela o Conselho confere o resultado
            pelo peso das missões fechadas. Um prêmio em dinheiro, quando houver, é só registro e é pago fora da plataforma.
          </p>

          {showForm && (
            <section className="mb-8 p-4 cmd-card flex flex-col gap-3">
              <label className="flex flex-col gap-1"><span className={labelClass}>Seu projeto</span>
                <select value={form.proposerProjectId} onChange={(e) => setField('proposerProjectId', e.target.value)} className={inputClass}>
                  <option value="">Escolha</option>
                  {myProjects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1"><span className={labelClass}>Projeto do adversário (o líder dele será desafiado)</span>
                <select value={form.opponentProjectId} onChange={(e) => setField('opponentProjectId', e.target.value)} className={inputClass}>
                  <option value="">Escolha</option>
                  {opponentProjects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1"><span className={labelClass}>Objetivo (até 280 caracteres)</span>
                <textarea value={form.objective} maxLength={280} rows={2} onChange={(e) => setField('objective', e.target.value)} className={inputClass} />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1"><span className={labelClass}>Início da janela</span><input type="date" value={form.windowStart} onChange={(e) => setField('windowStart', e.target.value)} className={inputClass} /></label>
                <label className="flex flex-col gap-1"><span className={labelClass}>Fim da janela (exclusivo)</span><input type="date" value={form.windowEnd} onChange={(e) => setField('windowEnd', e.target.value)} className={inputClass} /></label>
                <label className="flex flex-col gap-1"><span className={labelClass}>Aposta (Dracmas)</span><input type="number" min={1} value={form.wagerAmount} onChange={(e) => setField('wagerAmount', e.target.value)} className={inputClass} /></label>
                <label className="flex flex-col gap-1"><span className={labelClass}>Piso de missões</span><input type="number" min={0} value={form.minMissions} onChange={(e) => setField('minMissions', e.target.value)} className={inputClass} /></label>
                <label className="flex flex-col gap-1"><span className={labelClass}>Prazo de contestação (horas)</span><input type="number" min={1} max={336} value={form.contestHours} onChange={(e) => setField('contestHours', e.target.value)} className={inputClass} /></label>
                <label className="flex flex-col gap-1"><span className={labelClass}>Prêmio em dinheiro (opcional)</span><input type="number" min={0} value={form.prizeAmount} onChange={(e) => setField('prizeAmount', e.target.value)} className={inputClass} /></label>
              </div>
              {Number(form.prizeAmount) > 0 && (
                <label className="flex flex-col gap-1"><span className={labelClass}>Quem paga o prêmio e de onde sai (ex.: Reserva, Holding)</span><input value={form.prizeSource} onChange={(e) => setField('prizeSource', e.target.value)} className={inputClass} /></label>
              )}
              <p className="text-xs text-slate-500">Indicador: peso das missões de projeto fechadas na janela, comparado com a janela anterior de mesma duração.</p>
              <button type="button" disabled={busyId === 'new'} onClick={() => void handlePropose()} className={`${buttonClass} bg-violet-600 hover:bg-violet-500 text-white py-2`}>Enviar termos</button>
            </section>
          )}

          {isAdmin && (
            <section className="mb-8">
              <h2 className="text-sm font-bold text-white mb-3 flex items-center gap-2"><Gavel className="w-4 h-4 text-rose-400" /> Fila do Conselho</h2>
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nota do Conselho (opcional)" className={`${inputClass} mb-3`} />
              {council.length === 0 ? (
                <p className="text-sm text-slate-500 font-mono text-center py-4">Nada para decidir agora.</p>
              ) : (
                <div className="flex flex-col gap-2">{council.map((c) => renderChallenge(c, renderCouncil(c)))}</div>
              )}
            </section>
          )}

          <h2 className="text-sm font-bold text-white mb-3">Meus desafios</h2>
          {loading ? (
            <p className="text-sm text-slate-500 font-mono text-center py-10">Carregando...</p>
          ) : mine.length === 0 ? (
            <p className="text-sm text-slate-500 font-mono text-center py-10">Você ainda não tem desafios. Só líderes de projeto podem propor.</p>
          ) : (
            <div className="flex flex-col gap-2">{mine.map((c) => renderChallenge(c, renderParty(c)))}</div>
          )}
        </div>
      </main>
    </div>
  );
}
