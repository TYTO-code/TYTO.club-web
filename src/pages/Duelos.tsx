import { useCallback, useEffect, useState } from 'react';
import { Swords, Loader2, Gavel, Trophy, Plus } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import { useAlertModal } from '../components/AlertModalProvider';
import { getPublicUsers, type PublicUser } from '../services/userService';
import {
  acceptDuel,
  cancelDuel,
  confirmDuelResult,
  createDuel,
  declineDuel,
  disputeDuelResult,
  listDisputedDuels,
  listMyDuels,
  reportDuelResult,
  resolveDuelDispute,
  type Duel,
  type DuelStatus,
  type DuelType,
} from '../services/duelService';
import type { UserProfile } from '../types/userProfile';

interface DuelosPageProps {
  userData: UserProfile | null;
}

const STATUS_LABELS: Record<DuelStatus, string> = {
  pending: 'Aguardando resposta',
  declined: 'Recusado',
  cancelled: 'Cancelado',
  active: 'Em andamento',
  awaiting_payment: 'Aguardando pagamento',
  disputed: 'Em disputa',
  completed: 'Concluído',
};

const STATUS_CLASSES: Record<DuelStatus, string> = {
  pending: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  declined: 'bg-white/5 text-slate-400 border-white/10',
  cancelled: 'bg-white/5 text-slate-400 border-white/10',
  active: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
  awaiting_payment: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
  disputed: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  completed: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
};

const TYPE_LABELS: Record<DuelType, string> = {
  codigo: 'Código',
  hacking: 'Hacking',
  outro: 'Outro',
};

const inputClass =
  'w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500/50';
const buttonClass =
  'flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg font-bold uppercase tracking-widest text-[10px] transition-colors disabled:opacity-50';

function describeType(duel: Duel): string {
  return duel.type === 'outro' && duel.customType ? duel.customType : TYPE_LABELS[duel.type];
}

function formatDate(duel: Duel): string {
  const seconds = duel.createdAt?._seconds;
  return typeof seconds === 'number' ? new Date(seconds * 1000).toLocaleDateString('pt-BR') : '—';
}

function nameOf(duel: Duel, uid?: string | null): string {
  if (!uid) return '—';
  return uid === duel.challengerId ? duel.challengerName : duel.opponentName;
}

export default function DuelosPage({ userData }: DuelosPageProps) {
  const { showAlert, showConfirm } = useAlertModal();
  // `userData` vem do onSnapshot em App.tsx — o id do doc é o uid, mesmo se o campo `uid` faltar.
  const uid = userData?.uid || (typeof userData?.id === 'string' ? userData.id : '');
  const isAdmin = userData?.admin === true;

  const [duels, setDuels] = useState<Duel[]>([]);
  const [disputed, setDisputed] = useState<Duel[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [members, setMembers] = useState<PublicUser[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [opponentId, setOpponentId] = useState('');
  const [type, setType] = useState<DuelType>('codigo');
  const [customType, setCustomType] = useState('');
  const [rules, setRules] = useState('');
  const [wager, setWager] = useState('');

  const [disputingId, setDisputingId] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState('');

  const fetchDuels = useCallback(
    () =>
      Promise.all([listMyDuels(), isAdmin ? listDisputedDuels() : Promise.resolve<Duel[]>([])]),
    [isAdmin]
  );

  const applyDuels = useCallback(
    (result: Promise<[Duel[], Duel[]]>, isCancelled: () => boolean = () => false) =>
      result
        .then(([mine, open]) => {
          if (isCancelled()) return;
          setDuels(mine);
          setDisputed(open);
        })
        .catch((error) => {
          if (isCancelled()) return;
          showAlert(error instanceof Error ? error.message : 'Não foi possível carregar os duelos.', { type: 'error' });
        })
        .finally(() => {
          if (!isCancelled()) setLoading(false);
        }),
    [showAlert]
  );

  const reload = useCallback(() => applyDuels(fetchDuels()), [applyDuels, fetchDuels]);

  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    void applyDuels(fetchDuels(), () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [uid, applyDuels, fetchDuels]);

  useEffect(() => {
    if (!showForm || members.length > 0) return;
    getPublicUsers()
      .then((users) => setMembers(users.filter((member) => (member.uid || member.id) !== uid)))
      .catch((error) => console.error('Erro ao carregar membros:', error));
  }, [showForm, members.length, uid]);

  const run = async (id: string, action: () => Promise<unknown>, successMessage: string) => {
    setBusyId(id);
    try {
      await action();
      showAlert(successMessage, { type: 'success' });
      await reload();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível concluir a ação.', { type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const handleCreate = async () => {
    setCreating(true);
    try {
      await createDuel({
        opponentId,
        type,
        customType: type === 'outro' ? customType : undefined,
        rules,
        wagerAmount: Number(wager),
      });
      showAlert('Desafio enviado.', { type: 'success' });
      setShowForm(false);
      setOpponentId('');
      setCustomType('');
      setRules('');
      setWager('');
      await reload();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível criar o duelo.', { type: 'error' });
    } finally {
      setCreating(false);
    }
  };

  const handleReport = async (duel: Duel, winnerId: string) => {
    const confirmed = await showConfirm(`Reportar ${nameOf(duel, winnerId)} como vencedor(a)?`, {
      confirmLabel: 'Reportar',
    });
    if (confirmed) {
      await run(duel.id, () => reportDuelResult(duel.id, winnerId), 'Resultado reportado.');
    }
  };

  const handleConfirm = async (duel: Duel) => {
    const confirmed = await showConfirm(
      `Confirmar a derrota e pagar ${duel.wagerAmount.toLocaleString('pt-BR')} Ð para ${nameOf(duel, duel.reportedWinnerId)}?`,
      { confirmLabel: 'Pagar' }
    );
    if (confirmed) {
      await run(duel.id, () => confirmDuelResult(duel.id), 'Aposta paga.');
    }
  };

  const handleDispute = async (duel: Duel) => {
    await run(duel.id, () => disputeDuelResult(duel.id, disputeReason), 'Resultado contestado. O Conselho vai analisar.');
    setDisputingId(null);
    setDisputeReason('');
  };

  const renderActions = (duel: Duel) => {
    const busy = busyId === duel.id;
    const isChallenger = duel.challengerId === uid;
    const isOpponent = duel.opponentId === uid;
    const isReportedLoser = duel.reportedWinnerId != null && duel.reportedWinnerId !== uid;

    if (duel.status === 'pending' && isOpponent) {
      return (
        <div className="flex gap-2">
          <button type="button" disabled={busy} onClick={() => void run(duel.id, () => acceptDuel(duel.id), 'Desafio aceito.')} className={`${buttonClass} bg-emerald-600 hover:bg-emerald-500 text-white`}>
            Aceitar
          </button>
          <button type="button" disabled={busy} onClick={() => void run(duel.id, () => declineDuel(duel.id), 'Desafio recusado.')} className={`${buttonClass} bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200`}>
            Recusar
          </button>
        </div>
      );
    }

    if (duel.status === 'pending' && isChallenger) {
      return (
        <button type="button" disabled={busy} onClick={() => void run(duel.id, () => cancelDuel(duel.id), 'Desafio cancelado.')} className={`${buttonClass} bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200`}>
          Cancelar
        </button>
      );
    }

    if (duel.status === 'active') {
      return (
        <div className="flex flex-wrap gap-2">
          {[duel.challengerId, duel.opponentId].map((winnerId) => (
            <button key={winnerId} type="button" disabled={busy} onClick={() => void handleReport(duel, winnerId)} className={`${buttonClass} bg-cyan-600 hover:bg-cyan-500 text-white`}>
              <Trophy className="w-3 h-3" /> {winnerId === uid ? 'Eu venci' : `${nameOf(duel, winnerId)} venceu`}
            </button>
          ))}
        </div>
      );
    }

    if (duel.status === 'awaiting_payment' && isReportedLoser) {
      if (disputingId === duel.id) {
        return (
          <div className="flex flex-col gap-2 w-full sm:w-72">
            <textarea value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} placeholder="Por que o resultado está errado?" rows={2} className={inputClass} />
            <div className="flex gap-2">
              <button type="button" disabled={busy} onClick={() => void handleDispute(duel)} className={`${buttonClass} bg-rose-600 hover:bg-rose-500 text-white flex-1`}>
                Enviar contestação
              </button>
              <button type="button" onClick={() => setDisputingId(null)} className={`${buttonClass} bg-white/5 border border-white/10 text-slate-300`}>
                Voltar
              </button>
            </div>
          </div>
        );
      }

      return (
        <div className="flex gap-2">
          <button type="button" disabled={busy} onClick={() => void handleConfirm(duel)} className={`${buttonClass} bg-violet-600 hover:bg-violet-500 text-white`}>
            Confirmar e pagar
          </button>
          {/* Resultado arbitrado pelo Conselho (reportedBy nulo) não pode ser contestado de novo. */}
          {duel.reportedBy && (
            <button type="button" disabled={busy} onClick={() => setDisputingId(duel.id)} className={`${buttonClass} bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200`}>
              Contestar
            </button>
          )}
        </div>
      );
    }

    return null;
  };

  const renderDuel = (duel: Duel, actions: React.ReactNode) => {
    const opponentName = duel.challengerId === uid ? duel.opponentName : duel.challengerName;
    return (
      <div key={duel.id} className="bg-white/[0.03] border border-white/10 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <p className="text-sm font-bold text-white truncate">
              {uid && (duel.challengerId === uid || duel.opponentId === uid)
                ? `vs. ${opponentName}`
                : `${duel.challengerName} vs. ${duel.opponentName}`}
            </p>
            <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border ${STATUS_CLASSES[duel.status]}`}>
              {STATUS_LABELS[duel.status]}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            {describeType(duel)} · {duel.wagerAmount.toLocaleString('pt-BR')} Ð · {formatDate(duel)}
          </p>
          <p className="text-xs text-slate-500 mt-1 line-clamp-2">{duel.rules}</p>
          {duel.reportedWinnerId && duel.status !== 'completed' && (
            <p className="text-xs text-violet-300 mt-1">Vencedor(a) reportado(a): {nameOf(duel, duel.reportedWinnerId)}</p>
          )}
          {duel.winnerId && <p className="text-xs text-emerald-400 mt-1">Vencedor(a): {nameOf(duel, duel.winnerId)}</p>}
          {duel.disputeReason && <p className="text-xs text-rose-300 mt-1">Contestação: {duel.disputeReason}</p>}
        </div>
        {actions}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-cyan-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20" />

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="w-full max-w-3xl mx-auto">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-3">
              <Swords className="w-7 h-7 text-cyan-400" />
              <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">Duelos</h1>
            </div>
            <button type="button" onClick={() => setShowForm((open) => !open)} className={`${buttonClass} bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2`}>
              <Plus className="w-3.5 h-3.5" /> Desafiar
            </button>
          </div>
          <p className="text-sm text-slate-500 mb-8">
            Desafie outro membro apostando Dracmas. A aposta só sai da conta de quem perdeu quando ele confirma o
            resultado; em caso de contestação, o Conselho arbitra.
          </p>

          {showForm && (
            <div className="bg-white/[0.03] border border-white/10 rounded-xl p-5 mb-8 flex flex-col gap-3">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Oponente</label>
              <select value={opponentId} onChange={(e) => setOpponentId(e.target.value)} className={inputClass}>
                <option value="">Escolha um membro</option>
                {members.map((member) => (
                  <option key={member.uid || member.id} value={member.uid || member.id}>
                    {member.name} · {member.tier}
                  </option>
                ))}
              </select>

              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Tipo</label>
              <select value={type} onChange={(e) => setType(e.target.value as DuelType)} className={inputClass}>
                {(Object.keys(TYPE_LABELS) as DuelType[]).map((option) => (
                  <option key={option} value={option}>{TYPE_LABELS[option]}</option>
                ))}
              </select>
              {type === 'outro' && (
                <input value={customType} onChange={(e) => setCustomType(e.target.value)} placeholder="Descreva o tipo do duelo" className={inputClass} />
              )}

              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Regras</label>
              <textarea value={rules} onChange={(e) => setRules(e.target.value)} rows={3} placeholder="Como o duelo será decidido?" className={inputClass} />

              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Aposta (Ð)</label>
              <input type="number" min={1} step={1} value={wager} onChange={(e) => setWager(e.target.value)} className={inputClass} />

              <button type="button" disabled={creating} onClick={() => void handleCreate()} className={`${buttonClass} bg-cyan-600 hover:bg-cyan-500 text-white py-2.5 mt-2`}>
                {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Swords className="w-3.5 h-3.5" />}
                Enviar desafio
              </button>
            </div>
          )}

          {isAdmin && disputed.length > 0 && (
            <section className="mb-8">
              <h2 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                <Gavel className="w-4 h-4 text-rose-400" /> Disputas para arbitrar
              </h2>
              <div className="flex flex-col gap-2">
                {disputed.map((duel) =>
                  renderDuel(
                    duel,
                    <div className="flex flex-wrap gap-2">
                      {[duel.challengerId, duel.opponentId].map((winnerId) => (
                        <button
                          key={winnerId}
                          type="button"
                          disabled={busyId === duel.id}
                          onClick={() => void run(duel.id, () => resolveDuelDispute(duel.id, winnerId), 'Disputa resolvida.')}
                          className={`${buttonClass} bg-rose-600 hover:bg-rose-500 text-white`}
                        >
                          {nameOf(duel, winnerId)} venceu
                        </button>
                      ))}
                    </div>
                  )
                )}
              </div>
            </section>
          )}

          <h2 className="text-sm font-bold text-white mb-3">Meus duelos</h2>
          {loading ? (
            <p className="text-sm text-slate-500 font-mono text-center py-10">Carregando...</p>
          ) : duels.length === 0 ? (
            <p className="text-sm text-slate-500 font-mono text-center py-10">Você ainda não participou de nenhum duelo.</p>
          ) : (
            <div className="flex flex-col gap-2">{duels.map((duel) => renderDuel(duel, renderActions(duel)))}</div>
          )}
        </div>
      </main>
    </div>
  );
}
