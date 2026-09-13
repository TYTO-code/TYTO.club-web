import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { Vote, Loader2, ShieldCheck, Landmark, Crown, Users, RefreshCw } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import { auth, db } from '../services/firebase';
import { useAlertModal } from '../components/AlertModalProvider';
import { useEleicoesForCountry } from '../hooks/useEleicoes';
import { useEleicoesApiList } from '../hooks/useEleicaoApi';
import { useMemberNames } from '../hooks/useMemberNames';
import { usePolisList } from '../hooks/usePolisList';
import { registerCandidacy, castVote, resolveEleicaoIfDue, triggerPublicDraw } from '../services/electionService';
import { registerCandidacyApi, castVoteApi, forceApuracao, triggerSorteio } from '../services/eleicaoApiService';
import { canSelfCandidateInEleicao, canVoteInEleicao } from '../utils/eleicaoEligibility';
import { isEligibleForTribuno } from '../utils/tierValidation';
import { ABSTENCAO } from '../types/eleicao';
import type { Eleicao, EleicaoCandidate } from '../types/eleicao';
import type { ElectionResponse } from '../types/eleicaoApi';
import type { UserProfile } from '../types/userProfile';
import type { Polis } from '../types/polis';

interface EleicoesPageProps {
  userData: UserProfile | null;
}

function toMillis(value: unknown): number | null {
  if (value && typeof value === 'object' && 'toMillis' in value && typeof (value as { toMillis: unknown }).toMillis === 'function') {
    return (value as { toMillis: () => number }).toMillis();
  }
  return null;
}

function formatDate(value: unknown): string {
  const ms = toMillis(value);
  return ms ? new Date(ms).toLocaleString('pt-BR') : '-';
}

function formatIsoDate(value: string): string {
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? new Date(ms).toLocaleString('pt-BR') : '-';
}

const STATUS_LABEL: Record<Eleicao['status'], string> = {
  candidatura_votacao: '1º turno - candidatura e votação',
  segundo_turno: '2º turno',
  empate_pendente_sorteio: 'Empate - aguardando sorteio',
  aguardando_ratificacao: 'Aguardando ratificação do Dominatium',
  resolvida: 'Resolvida',
};

const STATUS_LABEL_API: Record<ElectionResponse['status'], string> = {
  ABERTA: '1º turno - candidatura e votação',
  SEGUNDO_TURNO: '2º turno',
  RESOLVIDA: 'Resolvida',
};

interface NomineeOption {
  uid: string;
  name: string;
  tier: string;
}

/** Membros de uma Polis, opcionalmente filtrados pelo tier mínimo de Tribuno — indicação normal exige o tier, indicação extraordinária dispensa. */
function usePolisMembersOptions(polisId?: string | null, excludeUids: string[] = [], requireTribunoTier = true) {
  const [members, setMembers] = useState<NomineeOption[]>([]);

  useEffect(() => {
    if (!polisId) {
      setMembers([]);
      return;
    }
    const unsubscribe = onSnapshot(query(collection(db, 'users'), where('polisId', '==', polisId)), (snapshot) => {
      const list = snapshot.docs
        .map((docSnap) => ({ uid: docSnap.id, name: (docSnap.data().name as string) ?? 'Membro', tier: (docSnap.data().tier as string) ?? '' }))
        .filter((m) => (!requireTribunoTier || isEligibleForTribuno(m.tier)) && !excludeUids.includes(m.uid));
      setMembers(list);
    });
    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [polisId, requireTribunoTier, excludeUids.join(',')]);

  return members;
}

/** Indicação (Tribuno, eleicoes-service): exige tier mínimo — variante extraordinária dispensa o tier mas exige justificativa por escrito. */
function NominateFormApi({
  polisId,
  excludeUids,
  extraordinary,
  onNominate,
}: {
  polisId: string | null;
  excludeUids: string[];
  extraordinary: boolean;
  onNominate: (uid: string, justification?: string) => void;
}) {
  const members = usePolisMembersOptions(polisId, excludeUids, !extraordinary);
  const [selectedUid, setSelectedUid] = useState('');
  const [justification, setJustification] = useState('');

  if (members.length === 0) return null;

  const canSubmit = selectedUid && (!extraordinary || justification.trim().length > 0);

  return (
    <div className="flex flex-col gap-2 mt-2">
      <div className="flex flex-col sm:flex-row gap-2">
        <select
          value={selectedUid}
          onChange={(e) => setSelectedUid(e.target.value)}
          className="flex-1 bg-black/50 border border-white/10 focus:border-violet-500/50 rounded-lg text-xs text-slate-200 h-9 px-2 outline-none"
        >
          <option value="">{extraordinary ? 'Indicação extraordinária (dispensa tier)...' : 'Indicar um membro elegível...'}</option>
          {members.map((m) => (
            <option key={m.uid} value={m.uid}>
              {m.name} {m.tier ? `(${m.tier})` : ''}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={!canSubmit}
          onClick={() => {
            onNominate(selectedUid, extraordinary ? justification.trim() : undefined);
            setSelectedUid('');
            setJustification('');
          }}
          className={`px-4 rounded-lg text-xs font-bold uppercase tracking-widest text-white transition-colors disabled:opacity-40 ${
            extraordinary ? 'bg-amber-600 hover:bg-amber-500' : 'bg-violet-600 hover:bg-violet-500'
          }`}
        >
          Indicar
        </button>
      </div>
      {extraordinary && (
        <textarea
          value={justification}
          onChange={(e) => setJustification(e.target.value)}
          placeholder="Justificativa por escrito (obrigatória para indicação extraordinária)..."
          rows={2}
          className="w-full bg-black/50 border border-white/10 focus:border-amber-500/50 rounded-lg text-xs text-slate-200 p-2 outline-none resize-none"
        />
      )}
    </div>
  );
}

/** Card de uma eleição de Tribuno/Conselho via eleicoes-service — a fonte de verdade é sempre a resposta da API, nunca cálculo local. */
function RestElectionCard({
  election,
  userData,
  uid,
  polisList,
  busyKey,
  setBusyKey,
  showAlert,
  showConfirm,
  onChanged,
}: {
  election: ElectionResponse;
  userData: UserProfile | null;
  uid?: string;
  polisList: Polis[];
  busyKey: string | null;
  setBusyKey: (key: string | null) => void;
  showAlert: (msg: string, opts?: { type?: 'success' | 'error' | 'info' | 'warning' }) => void;
  showConfirm: (msg: string, opts?: { confirmLabel?: string }) => Promise<boolean>;
  onChanged: () => void;
}) {
  const cardKey = `api:${election.id}`;
  const isBusy = busyKey === cardKey;
  const polisName = election.polisId ? polisList.find((p) => p.id === election.polisId)?.name ?? election.polisId : null;
  const isCandidate = uid ? election.candidates.some((c) => c.memberId === uid) : false;
  const isOverdue = election.status !== 'RESOLVIDA' && Date.now() >= new Date(election.currentRoundDeadline).getTime();

  const namesToResolve = [
    ...election.candidates.map((c) => c.memberId),
    ...(election.winnerMemberId ? [election.winnerMemberId] : []),
    ...(election.draw?.tiedCandidateIds ?? []),
  ];
  const names = useMemberNames(namesToResolve);

  const canSelfCandidate = election.status === 'ABERTA' && Boolean(uid) && !isCandidate;
  const canNominate = election.type === 'TRIBUNO' && election.status === 'ABERTA' && userData?.conselheiro === true && !isCandidate;
  const canVote = (election.status === 'ABERTA' || election.status === 'SEGUNDO_TURNO') && Boolean(uid) && !isCandidate && election.candidates.length > 0;
  const canSortear = election.status === 'SEGUNDO_TURNO' && isOverdue;

  const handleCandidatar = async () => {
    if (!uid) return;
    setBusyKey(cardKey);
    try {
      await registerCandidacyApi(election.id, { candidateMemberId: uid, type: 'AUTOCANDIDATURA' });
      showAlert('Candidatura registrada.', { type: 'success' });
      onChanged();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível se candidatar.', { type: 'error' });
    } finally {
      setBusyKey(null);
    }
  };

  const handleNominate = async (nomineeUid: string, justification?: string) => {
    if (!uid) return;
    setBusyKey(cardKey);
    try {
      await registerCandidacyApi(election.id, {
        candidateMemberId: nomineeUid,
        type: justification !== undefined ? 'INDICACAO_EXTRAORDINARIA' : 'INDICACAO',
        nominatedByMemberId: uid,
        justification: justification ?? null,
      });
      showAlert('Indicação registrada.', { type: 'success' });
      onChanged();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível indicar este candidato.', { type: 'error' });
    } finally {
      setBusyKey(null);
    }
  };

  const handleVotar = async (candidateId: string) => {
    if (!uid) return;
    const confirmed = await showConfirm('Confirmar este voto? Não é possível trocar depois.', { confirmLabel: 'Confirmar Voto' });
    if (!confirmed) return;

    setBusyKey(cardKey);
    try {
      await castVoteApi(election.id, { voterMemberId: uid, candidateId });
      showAlert('Voto registrado.', { type: 'success' });
      onChanged();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível votar.', { type: 'error' });
    } finally {
      setBusyKey(null);
    }
  };

  const handleAtualizar = async () => {
    setBusyKey(cardKey);
    try {
      await forceApuracao(election.id);
      onChanged();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível apurar.', { type: 'error' });
    } finally {
      setBusyKey(null);
    }
  };

  const handleSortear = async () => {
    if (!uid) return;
    const confirmed = await showConfirm('Realizar sorteio público entre os candidatos empatados? Isso decide o vencedor imediatamente.', {
      confirmLabel: 'Sortear',
    });
    if (!confirmed) return;

    setBusyKey(cardKey);
    try {
      await triggerSorteio(election.id, { triggeredByMemberId: uid });
      showAlert('Sorteio realizado.', { type: 'success' });
      onChanged();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível sortear.', { type: 'error' });
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="hud-corners-cyan p-4 bg-black/30 border border-cyan-500/10">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            {election.type === 'TRIBUNO' ? (
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
            ) : (
              <Landmark className="w-4 h-4 text-violet-400" />
            )}
            <p className="text-sm font-bold text-white">
              {election.type === 'TRIBUNO' ? `Tribuno de ${polisName ?? 'Polis'}` : 'Conselho Nacional'}
            </p>
          </div>
          <p className="text-xs text-slate-500">
            {STATUS_LABEL_API[election.status]} · Turno {election.currentRound} · Prazo: {formatIsoDate(election.currentRoundDeadline)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isOverdue && election.status !== 'RESOLVIDA' && (
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-md border text-amber-400 bg-amber-500/10 border-amber-500/20">
              Prazo vencido
            </span>
          )}
          {election.status !== 'RESOLVIDA' && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleAtualizar()}
              title="Atualizar apuração"
              className="text-slate-400 hover:text-cyan-300 disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {election.status === 'RESOLVIDA' ? (
        <div className="space-y-1">
          <p className="text-sm text-emerald-400 font-bold">
            Vencedor(a): {election.winnerMemberId ? names[election.winnerMemberId] ?? election.winnerMemberId : '-'}
          </p>
          {election.draw && (
            <p className="text-xs text-slate-500 font-mono">
              Decidido por sorteio público entre: {election.draw.tiedCandidateIds.map((id) => names[id] ?? id).join(', ')}
            </p>
          )}
          <p className="text-[11px] text-slate-600 font-mono">
            Por sigilo de voto, a contagem individual não é exposta pela API (decisão de negócio).
          </p>
        </div>
      ) : (
        <>
          {election.candidates.length === 0 ? (
            <p className="text-xs text-slate-500 font-mono mb-2">Nenhum candidato registrado ainda.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5 mb-2">
              {election.candidates.map((c) => (
                <span key={c.id} className="text-xs font-bold text-slate-200 bg-slate-800/60 px-2.5 py-1 rounded-full border border-white/10">
                  {names[c.memberId] ?? c.memberId}
                  {c.type !== 'AUTOCANDIDATURA' && (
                    <span className="text-slate-500 font-normal"> · {c.type === 'INDICACAO_EXTRAORDINARIA' ? 'indicação extraordinária' : 'indicado'}</span>
                  )}
                </span>
              ))}
            </div>
          )}

          {canSelfCandidate && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleCandidatar()}
              className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors mb-2"
            >
              {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" /> : 'Candidatar-se'}
            </button>
          )}

          {canNominate && (
            <>
              <NominateFormApi
                polisId={election.polisId}
                excludeUids={election.candidates.map((c) => c.memberId)}
                extraordinary={false}
                onNominate={(nomineeUid) => void handleNominate(nomineeUid)}
              />
              <NominateFormApi
                polisId={election.polisId}
                excludeUids={election.candidates.map((c) => c.memberId)}
                extraordinary
                onNominate={(nomineeUid, justification) => void handleNominate(nomineeUid, justification)}
              />
            </>
          )}

          {canVote && (
            <div className="flex flex-wrap gap-2 mt-2">
              {election.candidates.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleVotar(c.id)}
                  className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-widest text-white transition-colors"
                >
                  <Vote className="w-3.5 h-3.5" /> {names[c.memberId] ?? c.memberId}
                </button>
              ))}
            </div>
          )}
          {isCandidate && <p className="text-xs text-slate-500 font-mono mt-2">Você se absteve por ser candidato(a) (impedimento).</p>}

          {canSortear && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleSortear()}
              className="w-full mt-3 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors"
            >
              Sortear publicamente
            </button>
          )}
        </>
      )}
    </div>
  );
}

export default function EleicoesPage({ userData }: EleicoesPageProps) {
  const { showAlert, showConfirm } = useAlertModal();
  const { eleicoes, loading: loadingLegacy } = useEleicoesForCountry(userData?.countryCode);
  const { elections, loading: loadingApi, refetch: refetchApi } = useEleicoesApiList({ reinoId: userData?.countryCode });
  const { polisList } = usePolisList();
  const uid = auth.currentUser?.uid;
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const isAdmin = userData?.admin === true;
  const loading = loadingLegacy && loadingApi;

  // Rex e voto popular de vacância total do Conselho não têm equivalente no eleicoes-service —
  // seguem no fluxo legado (Firestore) até o backend ganhar um endpoint pra eles.
  const eleicoesLegacyRelevantes = eleicoes.filter((e) => e.type === 'rex' || e.popularVote === true);
  const abertasLegacy = eleicoesLegacyRelevantes
    .filter((e) => e.status !== 'resolvida')
    .sort((a, b) => (toMillis(a.closesAt) ?? 0) - (toMillis(b.closesAt) ?? 0));
  const resolvidasLegacy = eleicoesLegacyRelevantes.filter((e) => e.status === 'resolvida');

  const abertasApi = elections
    .filter((e) => e.status !== 'RESOLVIDA')
    .sort((a, b) => new Date(a.currentRoundDeadline).getTime() - new Date(b.currentRoundDeadline).getTime());
  const resolvidasApi = elections.filter((e) => e.status === 'RESOLVIDA');

  useEffect(() => {
    if (!isAdmin || !uid) return;
    abertasLegacy.forEach((eleicao) => {
      const closesAtMs = toMillis(eleicao.closesAt);
      if (closesAtMs && Date.now() >= closesAtMs && eleicao.status !== 'empate_pendente_sorteio') {
        resolveEleicaoIfDue(eleicao.id, uid).catch((error) => console.error('Erro ao resolver eleição vencida:', error));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, uid, abertasLegacy.map((e) => `${e.id}:${e.status}`).join(',')]);

  const handleCandidatar = async (eleicao: Eleicao) => {
    if (!uid || !userData) return;
    setBusyKey(`legacy:${eleicao.id}`);
    try {
      await registerCandidacy(eleicao.id, { uid, name: userData.name ?? userData.displayName ?? 'Membro', tier: userData.tier ?? '' });
      showAlert('Candidatura registrada.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível se candidatar.', { type: 'error' });
    } finally {
      setBusyKey(null);
    }
  };

  const handleVotar = async (eleicao: Eleicao, choice: string) => {
    if (!uid) return;
    const confirmed = await showConfirm('Confirmar este voto? Não é possível trocar depois.', { confirmLabel: 'Confirmar Voto' });
    if (!confirmed) return;

    setBusyKey(`legacy:${eleicao.id}`);
    try {
      await castVote(eleicao.id, uid, choice);
      showAlert('Voto registrado.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível votar.', { type: 'error' });
    } finally {
      setBusyKey(null);
    }
  };

  const handleResolverAgora = async (eleicao: Eleicao) => {
    if (!uid) return;
    setBusyKey(`legacy:${eleicao.id}`);
    try {
      const result = await resolveEleicaoIfDue(eleicao.id, uid);
      showAlert(result.changed ? 'Apuração processada.' : 'Prazo ainda não venceu, ou já resolvida.', { type: result.changed ? 'success' : 'info' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível apurar.', { type: 'error' });
    } finally {
      setBusyKey(null);
    }
  };

  const handleSortear = async (eleicao: Eleicao) => {
    if (!uid) return;
    const confirmed = await showConfirm('Realizar sorteio público entre os candidatos empatados? Isso decide o vencedor imediatamente.', {
      confirmLabel: 'Sortear',
    });
    if (!confirmed) return;

    setBusyKey(`legacy:${eleicao.id}`);
    try {
      await triggerPublicDraw(eleicao.id, uid);
      showAlert('Sorteio realizado.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível sortear.', { type: 'error' });
    } finally {
      setBusyKey(null);
    }
  };

  const renderLegacyCard = (eleicao: Eleicao) => {
    const candidatePool = eleicao.round === 1 ? Object.keys(eleicao.candidates ?? {}) : eleicao.round2CandidateUids ?? [];
    const isVoter = uid ? eleicao.eligibleVoterUids.includes(uid) : false;
    const isCandidate = uid ? Boolean(eleicao.candidates?.[uid]) : false;
    const votesThisRound = (eleicao.round === 1 ? eleicao.votesRound1 : eleicao.votesRound2) ?? {};
    const alreadyVoted = uid ? Boolean(votesThisRound[uid]) : false;
    const canVote = canVoteInEleicao(eleicao, uid);
    const canSelfCandidate = canSelfCandidateInEleicao(eleicao, userData, uid);
    const busyThis = busyKey === `legacy:${eleicao.id}`;
    const closesAtMs = toMillis(eleicao.closesAt);
    const isOverdue = closesAtMs !== null && Date.now() >= closesAtMs && eleicao.status !== 'resolvida';

    return (
      <div key={eleicao.id} className="hud-corners-cyan p-4 bg-black/30 border border-cyan-500/10">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              {eleicao.type === 'rex' ? (
                <Crown className="w-4 h-4 text-amber-400" />
              ) : (
                <Landmark className="w-4 h-4 text-violet-400" />
              )}
              <p className="text-sm font-bold text-white">
                {eleicao.type === 'rex' ? 'Rex' : 'Conselho Nacional (voto popular)'}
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
                    {c.name} - <span className="neon-text font-bold">{round1Count}</span> voto(s) no 1º turno{eleicao.votesRound2 ? <> , <span className="neon-text font-bold">{round2Count}</span> no 2º turno</> : ''}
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
                disabled={busyThis}
                onClick={() => void handleCandidatar(eleicao)}
                className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors mb-2"
              >
                {busyThis ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" /> : 'Candidatar-se'}
              </button>
            )}

            {canVote && (
              <div className="flex flex-wrap gap-2 mt-2">
                {candidatePool.map((cUid) => {
                  const candidate = eleicao.candidates?.[cUid];
                  if (!candidate) return null;
                  return (
                    <button
                      key={cUid}
                      type="button"
                      disabled={busyThis}
                      onClick={() => void handleVotar(eleicao, cUid)}
                      className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-widest text-white transition-colors"
                    >
                      <Vote className="w-3.5 h-3.5" /> {candidate.name}
                    </button>
                  );
                })}
                <button
                  type="button"
                  disabled={busyThis}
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
            disabled={busyThis}
            onClick={() => void handleSortear(eleicao)}
            className="w-full mt-3 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors"
          >
            Sortear publicamente
          </button>
        )}
        {isAdmin && isOverdue && eleicao.status !== 'empate_pendente_sorteio' && (
          <button
            type="button"
            disabled={busyThis}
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
            Candidatura e votação para Tribuno de Polis e Conselho Nacional (via eleicoes-service), além de Rex e voto
            popular de vacância total do Conselho (Carta Institucional, Art. II/IV/V).
          </p>

          {loading ? (
            <p className="text-sm text-slate-500 font-mono text-center py-10">Carregando...</p>
          ) : (
            <div className="space-y-8">
              <section>
                <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-2">
                  <Users className="w-4 h-4" /> Tribuno e Conselho — eleições abertas
                </h2>
                {abertasApi.length === 0 ? (
                  <p className="text-sm text-slate-500 font-mono">Nenhuma eleição aberta no momento.</p>
                ) : (
                  <div className="space-y-3">
                    {abertasApi.map((e) => (
                      <RestElectionCard
                        key={e.id}
                        election={e}
                        userData={userData}
                        uid={uid}
                        polisList={polisList}
                        busyKey={busyKey}
                        setBusyKey={setBusyKey}
                        showAlert={showAlert}
                        showConfirm={showConfirm}
                        onChanged={() => void refetchApi()}
                      />
                    ))}
                  </div>
                )}
              </section>

              {resolvidasApi.length > 0 && (
                <section>
                  <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">Tribuno e Conselho — resultados</h2>
                  <div className="space-y-3">
                    {resolvidasApi.map((e) => (
                      <RestElectionCard
                        key={e.id}
                        election={e}
                        userData={userData}
                        uid={uid}
                        polisList={polisList}
                        busyKey={busyKey}
                        setBusyKey={setBusyKey}
                        showAlert={showAlert}
                        showConfirm={showConfirm}
                        onChanged={() => void refetchApi()}
                      />
                    ))}
                  </div>
                </section>
              )}

              <section>
                <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-2">
                  <Crown className="w-4 h-4" /> Rex e voto popular — eleições abertas
                </h2>
                {abertasLegacy.length === 0 ? (
                  <p className="text-sm text-slate-500 font-mono">Nenhuma eleição aberta no momento.</p>
                ) : (
                  <div className="space-y-3">{abertasLegacy.map(renderLegacyCard)}</div>
                )}
              </section>

              {resolvidasLegacy.length > 0 && (
                <section>
                  <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">Rex e voto popular — resultados</h2>
                  <div className="space-y-3">{resolvidasLegacy.map(renderLegacyCard)}</div>
                </section>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
