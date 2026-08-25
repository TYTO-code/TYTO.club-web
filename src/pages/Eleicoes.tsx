import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { Vote, Loader2, ShieldCheck, Landmark, Crown, Users } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import { auth, db } from '../services/firebase';
import { useAlertModal } from '../components/AlertModalProvider';
import { useEleicoesForCountry } from '../hooks/useEleicoes';
import { registerCandidacy, castVote, resolveEleicaoIfDue, triggerPublicDraw } from '../services/electionService';
import { canSelfCandidateInEleicao, canVoteInEleicao } from '../utils/eleicaoEligibility';
import { isEligibleForTribuno } from '../utils/tierValidation';
import { ABSTENCAO } from '../types/eleicao';
import type { Eleicao, EleicaoCandidate } from '../types/eleicao';
import type { UserProfile } from '../types/userProfile';

interface EleicoesPageProps {
  userData: UserProfile | null;
}

/** A API externa serializa datas como epoch (ms), ISO string, ou `{_seconds}`/`{seconds}` — não mais como `Timestamp` do Firestore. */
function toMillis(value: unknown): number | null {
  if (value == null) return null;
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : parsed;
  }
  if (typeof value === 'object') {
    if ('toMillis' in value && typeof (value as { toMillis: unknown }).toMillis === 'function') {
      return (value as { toMillis: () => number }).toMillis();
    }
    const seconds = (value as { _seconds?: number; seconds?: number })._seconds ?? (value as { seconds?: number }).seconds;
    if (typeof seconds === 'number') return seconds * 1000;
  }
  return null;
}

function formatDate(value: unknown): string {
  const ms = toMillis(value);
  return ms ? new Date(ms).toLocaleString('pt-BR') : '—';
}

const STATUS_LABEL: Record<Eleicao['status'], string> = {
  candidatura_votacao: '1º turno — candidatura e votação',
  segundo_turno: '2º turno',
  empate_pendente_sorteio: 'Empate — aguardando sorteio',
  aguardando_ratificacao: 'Aguardando ratificação do Dominatium',
  resolvida: 'Resolvida',
};

interface NomineeOption {
  uid: string;
  name: string;
  tier: string;
}

/** Membros elegíveis da Polis, pra um Conselheiro indicar um candidato a Tribuno sem precisar digitar um UID. */
function useEligiblePolisMembers(polisId?: string | null, excludeUids: string[] = []) {
  const [members, setMembers] = useState<NomineeOption[]>([]);

  useEffect(() => {
    if (!polisId) {
      setMembers([]);
      return;
    }
    const unsubscribe = onSnapshot(query(collection(db, 'users'), where('polisId', '==', polisId)), (snapshot) => {
      const list = snapshot.docs
        .map((docSnap) => ({ uid: docSnap.id, name: (docSnap.data().name as string) ?? 'Membro', tier: (docSnap.data().tier as string) ?? '' }))
        .filter((m) => isEligibleForTribuno(m.tier) && !excludeUids.includes(m.uid));
      setMembers(list);
    });
    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [polisId, excludeUids.join(',')]);

  return members;
}

function NominateForm({ eleicao, onNominate }: { eleicao: Eleicao; onNominate: (uid: string, name: string) => void }) {
  const candidateUids = Object.keys(eleicao.candidates ?? {});
  const members = useEligiblePolisMembers(eleicao.polisId, candidateUids);
  const [selectedUid, setSelectedUid] = useState('');

  if (members.length === 0) return null;

  return (
    <div className="flex flex-col sm:flex-row gap-2 mt-2">
      <select
        value={selectedUid}
        onChange={(e) => setSelectedUid(e.target.value)}
        className="flex-1 bg-black/50 border border-white/10 focus:border-violet-500/50 rounded-lg text-xs text-slate-200 h-9 px-2 outline-none"
      >
        <option value="">Indicar um membro elegível...</option>
        {members.map((m) => (
          <option key={m.uid} value={m.uid}>
            {m.name} ({m.tier})
          </option>
        ))}
      </select>
      <button
        type="button"
        disabled={!selectedUid}
        onClick={() => {
          const member = members.find((m) => m.uid === selectedUid);
          if (member) onNominate(member.uid, member.name);
          setSelectedUid('');
        }}
        className="bg-violet-600 hover:bg-violet-500 disabled:opacity-40 px-4 rounded-lg text-xs font-bold uppercase tracking-widest text-white transition-colors"
      >
        Indicar
      </button>
    </div>
  );
}

export default function EleicoesPage({ userData }: EleicoesPageProps) {
  const { showAlert, showConfirm } = useAlertModal();
  const { eleicoes, loading, refresh } = useEleicoesForCountry(userData?.countryCode);
  const uid = auth.currentUser?.uid;
  const [busyId, setBusyId] = useState<string | null>(null);

  const isAdmin = userData?.admin === true;
  const abertas = eleicoes.filter((e) => e.status !== 'resolvida').sort((a, b) => (toMillis(a.closesAt) ?? 0) - (toMillis(b.closesAt) ?? 0));
  const resolvidas = eleicoes.filter((e) => e.status === 'resolvida');

  useEffect(() => {
    if (!isAdmin || !uid) return;
    abertas.forEach((eleicao) => {
      const closesAtMs = toMillis(eleicao.closesAt);
      if (closesAtMs && Date.now() >= closesAtMs && eleicao.status !== 'empate_pendente_sorteio') {
        resolveEleicaoIfDue(eleicao.id, uid)
          .then((result) => {
            if (result.changed) void refresh();
          })
          .catch((error) => console.error('Erro ao resolver eleição vencida:', error));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, uid, abertas.map((e) => `${e.id}:${e.status}`).join(',')]);

  const handleCandidatar = async (eleicao: Eleicao) => {
    if (!uid || !userData) return;
    setBusyId(eleicao.id);
    try {
      await registerCandidacy(eleicao.id, { uid, name: userData.name ?? userData.displayName ?? 'Membro', tier: userData.tier ?? '' });
      showAlert('Candidatura registrada.', { type: 'success' });
      await refresh();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível se candidatar.', { type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const handleNominate = async (eleicao: Eleicao, nomineeUid: string, nomineeName: string) => {
    if (!uid || !userData) return;
    setBusyId(eleicao.id);
    try {
      await registerCandidacy(eleicao.id, {
        uid: nomineeUid,
        name: nomineeName,
        tier: '',
        nominatedByUid: uid,
        nominatedByName: userData.name ?? userData.displayName ?? 'Um Conselheiro',
      });
      showAlert('Indicação registrada.', { type: 'success' });
      await refresh();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível indicar este candidato.', { type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const handleVotar = async (eleicao: Eleicao, choice: string) => {
    if (!uid) return;
    const confirmed = await showConfirm('Confirmar este voto? Não é possível trocar depois.', { confirmLabel: 'Confirmar Voto' });
    if (!confirmed) return;

    setBusyId(eleicao.id);
    try {
      await castVote(eleicao.id, uid, choice);
      showAlert('Voto registrado.', { type: 'success' });
      await refresh();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível votar.', { type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const handleResolverAgora = async (eleicao: Eleicao) => {
    if (!uid) return;
    setBusyId(eleicao.id);
    try {
      const result = await resolveEleicaoIfDue(eleicao.id, uid);
      showAlert(result.changed ? 'Apuração processada.' : 'Prazo ainda não venceu, ou já resolvida.', { type: result.changed ? 'success' : 'info' });
      if (result.changed) await refresh();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível apurar.', { type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const handleSortear = async (eleicao: Eleicao) => {
    if (!uid) return;
    const confirmed = await showConfirm('Realizar sorteio público entre os candidatos empatados? Isso decide o vencedor imediatamente.', {
      confirmLabel: 'Sortear',
    });
    if (!confirmed) return;

    setBusyId(eleicao.id);
    try {
      await triggerPublicDraw(eleicao.id, uid);
      showAlert('Sorteio realizado.', { type: 'success' });
      await refresh();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível sortear.', { type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const renderCard = (eleicao: Eleicao) => {
    const candidatePool = eleicao.round === 1 ? Object.keys(eleicao.candidates ?? {}) : eleicao.round2CandidateUids ?? [];
    const isVoter = uid ? eleicao.eligibleVoterUids.includes(uid) : false;
    const isCandidate = uid ? Boolean(eleicao.candidates?.[uid]) : false;
    const votesThisRound = (eleicao.round === 1 ? eleicao.votesRound1 : eleicao.votesRound2) ?? {};
    const alreadyVoted = uid ? Boolean(votesThisRound[uid]) : false;
    const canVote = canVoteInEleicao(eleicao, uid);
    const canSelfCandidate = canSelfCandidateInEleicao(eleicao, userData, uid);
    const canNominate = eleicao.type === 'tribuno' && eleicao.status === 'candidatura_votacao' && isVoter && !isCandidate;
    const closesAtMs = toMillis(eleicao.closesAt);
    const isOverdue = closesAtMs !== null && Date.now() >= closesAtMs && eleicao.status !== 'resolvida';

    return (
      <div key={eleicao.id} className="hud-corners-cyan p-4 bg-black/30 border border-cyan-500/10">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              {eleicao.type === 'tribuno' ? (
                <ShieldCheck className="w-4 h-4 text-cyan-400" />
              ) : eleicao.type === 'rex' ? (
                <Crown className="w-4 h-4 text-amber-400" />
              ) : (
                <Landmark className="w-4 h-4 text-violet-400" />
              )}
              <p className="text-sm font-bold text-white">
                {eleicao.type === 'tribuno' ? `Tribuno de ${eleicao.polisName}` : eleicao.type === 'rex' ? 'Rex' : 'Conselho Nacional'}
              </p>
            </div>
            <p className="text-xs text-slate-500">
              {STATUS_LABEL[eleicao.status]} · Turno {eleicao.round} · Prazo: {formatDate(eleicao.closesAt)}
            </p>
          </div>
          {isOverdue && eleicao.status !== 'empate_pendente_sorteio' && (
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-md border text-amber-400 bg-amber-500/10 border-amber-500/20">
              Prazo vencido
            </span>
          )}
        </div>

        {eleicao.status === 'resolvida' && eleicao.resolution ? (
          <div className="space-y-2">
            <p className="text-sm text-emerald-400 font-bold">
              Vencedor(a): {eleicao.resolution.winnerName}{' '}
              <span className="text-xs text-slate-500 font-normal">({eleicao.resolution.decidedBy})</span>
            </p>
            <div className="text-xs text-slate-400 space-y-1">
              {Object.values(eleicao.candidates ?? {}).map((c) => {
                const round1Count = Object.values(eleicao.votesRound1 ?? {}).filter((v) => v === c.uid).length;
                const round2Count = Object.values(eleicao.votesRound2 ?? {}).filter((v) => v === c.uid).length;
                return (
                  <p key={c.uid}>
                    {c.name} — <span className="neon-text font-bold">{round1Count}</span> voto(s) no 1º turno{eleicao.votesRound2 ? <> , <span className="neon-text font-bold">{round2Count}</span> no 2º turno</> : ''}
                  </p>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            {Object.keys(eleicao.candidates ?? {}).length === 0 ? (
              <p className="text-xs text-slate-500 font-mono mb-2">Nenhum candidato registrado ainda.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {(eleicao.round === 1
                  ? Object.values(eleicao.candidates ?? {})
                  : (candidatePool.map((cUid) => eleicao.candidates?.[cUid]).filter(Boolean) as EleicaoCandidate[])
                ).map((c) => (
                  <span key={c.uid} className="text-xs font-bold text-slate-200 bg-slate-800/60 px-2.5 py-1 rounded-full border border-white/10">
                    {c.name}
                    {c.nominatedByName && <span className="text-slate-500 font-normal"> · indicado</span>}
                  </span>
                ))}
              </div>
            )}

            {canSelfCandidate && (
              <button
                type="button"
                disabled={busyId === eleicao.id}
                onClick={() => void handleCandidatar(eleicao)}
                className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors mb-2"
              >
                {busyId === eleicao.id ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" /> : 'Candidatar-se'}
              </button>
            )}

            {canNominate && <NominateForm eleicao={eleicao} onNominate={(nomineeUid, name) => void handleNominate(eleicao, nomineeUid, name)} />}

            {canVote && (
              <div className="flex flex-wrap gap-2 mt-2">
                {candidatePool.map((cUid) => {
                  const candidate = eleicao.candidates?.[cUid];
                  if (!candidate) return null;
                  return (
                    <button
                      key={cUid}
                      type="button"
                      disabled={busyId === eleicao.id}
                      onClick={() => void handleVotar(eleicao, cUid)}
                      className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-widest text-white transition-colors"
                    >
                      <Vote className="w-3.5 h-3.5" /> {candidate.name}
                    </button>
                  );
                })}
                <button
                  type="button"
                  disabled={busyId === eleicao.id}
                  onClick={() => void handleVotar(eleicao, ABSTENCAO)}
                  className="bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-50 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-widest text-slate-300 transition-colors"
                >
                  Abster-se
                </button>
              </div>
            )}
            {isVoter && alreadyVoted && <p className="text-xs text-slate-500 font-mono mt-2">Você já votou nesta eleição.</p>}
            {isCandidate && isVoter && <p className="text-xs text-slate-500 font-mono mt-2">Você se absteve por ser candidato(a) (Art. IV/V).</p>}
          </>
        )}

        {isAdmin && eleicao.status === 'empate_pendente_sorteio' && (
          <button
            type="button"
            disabled={busyId === eleicao.id}
            onClick={() => void handleSortear(eleicao)}
            className="w-full mt-3 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors"
          >
            Sortear publicamente
          </button>
        )}
        {isAdmin && isOverdue && eleicao.status !== 'empate_pendente_sorteio' && (
          <button
            type="button"
            disabled={busyId === eleicao.id}
            onClick={() => void handleResolverAgora(eleicao)}
            className="w-full mt-3 bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-slate-200 text-xs transition-colors"
          >
            Resolver agora
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-violet-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20" />

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="w-full max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <Vote className="w-7 h-7 text-violet-400" />
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">Eleições</h1>
          </div>
          <p className="text-sm text-slate-500 mb-8">
            Candidatura e votação secreta-na-interface para Tribuno de Polis, cadeiras do Conselho
            Nacional, e Rex (Carta Institucional, Art. II/IV/V).
          </p>

          {loading ? (
            <p className="text-sm text-slate-500 font-mono text-center py-10">Carregando...</p>
          ) : (
            <div className="space-y-8">
              <section>
                <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-2">
                  <Users className="w-4 h-4" /> Eleições abertas no seu país
                </h2>
                {abertas.length === 0 ? (
                  <p className="text-sm text-slate-500 font-mono">Nenhuma eleição aberta no momento.</p>
                ) : (
                  <div className="space-y-3">{abertas.map(renderCard)}</div>
                )}
              </section>

              {resolvidas.length > 0 && (
                <section>
                  <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">Resultados</h2>
                  <div className="space-y-3">{resolvidas.map(renderCard)}</div>
                </section>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
