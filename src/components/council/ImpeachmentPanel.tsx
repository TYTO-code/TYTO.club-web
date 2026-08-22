import { useEffect, useState } from 'react';
import { collection, getDocs, onSnapshot, query, where } from 'firebase/firestore';
import { Gavel, Loader2 } from 'lucide-react';
import { db } from '../../services/firebase';
import {
  castImpeachmentVote,
  proposeImpeachment,
  resolveAbuseFlag,
  resolveImpeachmentIfDue,
} from '../../services/conselhoImpeachmentService';
import { useAlertModal } from '../AlertModalProvider';
import type { ConselhoImpeachment, ImpeachmentVote } from '../../types/conselhoImpeachment';

interface RosterMember {
  uid: string;
  name: string;
}

const VOTE_LABEL: Record<ImpeachmentVote, string> = { remover: 'Remover', manter: 'Manter', abster: 'Abster-se' };

function toMillis(value: unknown): number | null {
  if (value && typeof value === 'object' && 'toMillis' in value) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return null;
}

/** Impeachment de Conselheiro — destituição por justa causa (Art. IV), com a contenção de abuso escalando ao Rex. */
export default function ImpeachmentPanel({
  countryCode,
  currentUid,
  currentName,
  isRex,
}: {
  countryCode?: string;
  currentUid?: string;
  currentName?: string;
  isRex: boolean;
}) {
  const { showAlert, showConfirm } = useAlertModal();
  const [roster, setRoster] = useState<RosterMember[]>([]);
  const [impeachments, setImpeachments] = useState<ConselhoImpeachment[]>([]);
  const [loading, setLoading] = useState(true);

  const [targetUid, setTargetUid] = useState('');
  const [justification, setJustification] = useState('');
  const [isProposing, setIsProposing] = useState(false);
  const [votingId, setVotingId] = useState<string | null>(null);
  const [resolvingAbuseId, setResolvingAbuseId] = useState<string | null>(null);
  const [abuseNote, setAbuseNote] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!countryCode) return;
    getDocs(query(collection(db, 'users'), where('conselheiro', '==', true), where('countryCode', '==', countryCode))).then((snap) => {
      setRoster(snap.docs.map((d) => ({ uid: d.id, name: (d.data().name as string) ?? 'Conselheiro' })));
    });
  }, [countryCode]);

  useEffect(() => {
    const q = query(collection(db, 'conselho_impeachments'), where('status', '==', 'voting'));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setImpeachments(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ConselhoImpeachment, 'id'>) })));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar impeachments:', error);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    impeachments.forEach((imp) => {
      const closesAtMs = toMillis(imp.closesAt);
      if (closesAtMs && Date.now() >= closesAtMs) {
        resolveImpeachmentIfDue(imp.id).catch((error) => console.error('Erro ao resolver impeachment vencido:', error));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [impeachments.map((imp) => `${imp.id}:${Object.keys(imp.votes ?? {}).length}`).join(',')]);

  const flaggedForMe = impeachments.filter((imp) => imp.abuseFlagged && !imp.abuseResolution);
  const myBallots = impeachments.filter((imp) => currentUid && imp.eligibleVoterUids.includes(currentUid) && !imp.votes?.[currentUid]);

  async function handlePropose(event: React.FormEvent) {
    event.preventDefault();
    if (!currentUid || !countryCode) return;
    const target = roster.find((member) => member.uid === targetUid);
    if (!target || !justification.trim()) {
      showAlert('Selecione o alvo e escreva a justificativa.', { type: 'warning' });
      return;
    }

    setIsProposing(true);
    try {
      await proposeImpeachment({
        targetUid: target.uid,
        targetName: target.name,
        countryCode,
        proposedByUid: currentUid,
        proposedByName: currentName ?? 'Conselheiro',
        justification,
      });
      setTargetUid('');
      setJustification('');
      showAlert('Impeachment proposto.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível propor o impeachment.', { type: 'error' });
    } finally {
      setIsProposing(false);
    }
  }

  async function handleVote(impeachmentId: string, vote: ImpeachmentVote) {
    if (!currentUid) return;
    if (vote === 'remover') {
      const confirmed = await showConfirm('Votar pela remoção deste Conselheiro?', { confirmLabel: 'Remover', tone: 'danger' });
      if (!confirmed) return;
    }
    setVotingId(impeachmentId);
    try {
      await castImpeachmentVote(impeachmentId, currentUid, vote);
      showAlert('Voto registrado.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível votar.', { type: 'error' });
    } finally {
      setVotingId(null);
    }
  }

  async function handleAbuseDecision(impeachmentId: string, decision: 'arquivado' | 'avocado_dominatium') {
    if (!currentUid) return;
    setResolvingAbuseId(impeachmentId);
    try {
      await resolveAbuseFlag(impeachmentId, currentUid, decision, abuseNote[impeachmentId] ?? '');
      showAlert('Decisão registrada.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível registrar a decisão.', { type: 'error' });
    } finally {
      setResolvingAbuseId(null);
    }
  }

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <Gavel className="w-4 h-4 text-rose-400" />
        Impeachment de Conselheiro (Art. IV)
      </h4>
      <p className="text-xs text-slate-500 mb-4">
        Destituição por justa causa — a qualquer momento, com justificativa. Cédula secreta:
        Remover, Manter ou Abster-se. Três "Manter" seguidos contra o mesmo alvo em 5 meses
        escalam ao Rex.
      </p>

      <form onSubmit={handlePropose} className="flex flex-col sm:flex-row gap-3 mb-5">
        <select
          value={targetUid}
          onChange={(event) => setTargetUid(event.target.value)}
          disabled={isProposing}
          className="sm:w-56 bg-black/50 border border-white/10 focus:border-rose-500/50 rounded-lg text-sm text-slate-200 h-11 px-3 outline-none transition-all cursor-pointer disabled:opacity-50"
        >
          <option value="">Alvo do impeachment...</option>
          {roster.filter((member) => member.uid !== currentUid).map((member) => (
            <option key={member.uid} value={member.uid}>{member.name}</option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Justificativa por escrito"
          value={justification}
          onChange={(event) => setJustification(event.target.value)}
          disabled={isProposing}
          className="flex-1 bg-black/50 border border-white/10 focus:border-rose-500/50 rounded-lg text-sm text-white h-11 px-3 outline-none transition-all disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={isProposing || !targetUid || !justification.trim()}
          className="bg-rose-600 hover:bg-rose-500 disabled:opacity-50 px-5 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center justify-center gap-2"
        >
          {isProposing ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Propor'}
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-slate-500 font-mono">Carregando...</p>
      ) : myBallots.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono">Nenhum impeachment pendente do seu voto.</p>
      ) : (
        <div className="flex flex-col gap-3 mb-2">
          {myBallots.map((imp) => (
            <div key={imp.id} className="bg-black/20 border border-white/5 rounded-lg p-4">
              <p className="text-sm font-bold text-slate-200">Alvo: {imp.targetName}</p>
              <p className="text-xs text-slate-500 italic mt-1 mb-3">"{imp.justification}"</p>
              <div className="flex gap-2">
                {(['remover', 'manter', 'abster'] as ImpeachmentVote[]).map((vote) => (
                  <button
                    key={vote}
                    type="button"
                    disabled={votingId === imp.id}
                    onClick={() => handleVote(imp.id, vote)}
                    className={`flex-1 py-2 rounded-lg font-bold uppercase tracking-widest text-[10px] transition-colors ${
                      vote === 'remover'
                        ? 'bg-rose-600 hover:bg-rose-500 text-white'
                        : vote === 'manter'
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
                    } disabled:opacity-50`}
                  >
                    {votingId === imp.id ? <Loader2 className="w-3 h-3 animate-spin mx-auto" /> : VOTE_LABEL[vote]}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {isRex && flaggedForMe.length > 0 && (
        <div className="mt-4 bg-amber-500/[0.06] border border-amber-500/20 rounded-lg p-4">
          <p className="text-xs font-bold text-amber-300 mb-3">Sinalizações de abuso pendentes da sua decisão</p>
          {flaggedForMe.map((imp) => (
            <div key={imp.id} className="bg-black/20 border border-white/5 rounded-lg p-3 mb-2 last:mb-0">
              <p className="text-xs text-slate-300 mb-2">3 impeachments seguidos mantidos contra {imp.targetName}.</p>
              <input
                type="text"
                value={abuseNote[imp.id] ?? ''}
                onChange={(event) => setAbuseNote((prev) => ({ ...prev, [imp.id]: event.target.value }))}
                placeholder="Nota da decisão (opcional)"
                className="w-full mb-2 bg-black/50 border border-white/10 focus:border-amber-500/50 rounded-lg text-sm text-white h-9 px-3 outline-none transition-all"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={resolvingAbuseId === imp.id}
                  onClick={() => handleAbuseDecision(imp.id, 'arquivado')}
                  className="flex-1 bg-black/40 hover:bg-black/60 border border-white/10 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-slate-300 text-[10px] transition-colors"
                >
                  Arquivar
                </button>
                <button
                  type="button"
                  disabled={resolvingAbuseId === imp.id}
                  onClick={() => handleAbuseDecision(imp.id, 'avocado_dominatium')}
                  className="flex-1 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-[10px] transition-colors"
                >
                  Avocar ao Dominatium
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
