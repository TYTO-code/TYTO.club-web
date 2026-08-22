import { addDoc, collection, doc, getDoc, getDocs, query, runTransaction, serverTimestamp, Timestamp, updateDoc, where } from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';
import { findSittingConselheiros, findSittingRex, grantConselheiro, grantRex } from './conselhoService';
import { assignTribuno } from './polisService';
import { addDays } from '../utils/loanEngine';
import { isEligibleForConselho, isEligibleForTribuno } from '../utils/tierValidation';
import { evaluateConselhoRound1, evaluateRound2, evaluateTribunoRound1 } from '../utils/eleicaoEngine';
import { ABSTENCAO } from '../types/eleicao';
import type { Eleicao, EleicaoResolution, EleicaoType } from '../types/eleicao';

const ROUND_LENGTH_DAYS = 7;

function roundCloseTimestamp(): Timestamp {
  return Timestamp.fromDate(addDays(new Date(), ROUND_LENGTH_DAYS));
}

async function hasActiveElection(field: 'polisId' | 'countryCode', value: string, type: EleicaoType): Promise<boolean> {
  const snap = await getDocs(query(collection(db, 'eleicoes'), where(field, '==', value)));
  return snap.docs.some((d) => {
    const data = d.data();
    return data.type === type && data.status !== 'resolvida';
  });
}

interface OpenTribunoInput {
  polisId: string;
  polisName: string;
  countryCode: string;
  openedByUid: string;
  openedByName: string;
}

/**
 * Abre eleição de Tribuno (Art. V) para uma Polis sem titular — disparável
 * por qualquer Conselheiro/admin do país, a partir do painel "Polis (Art. I
 * / Art. V)". Congela o roster de Conselheiros votantes na abertura e
 * notifica tanto os membros elegíveis daquela Polis (com o convite a se
 * candidatar) quanto os próprios Conselheiros que vão votar.
 */
export async function openTribunoElection(input: OpenTribunoInput): Promise<string> {
  const polisSnap = await getDoc(doc(db, 'polis', input.polisId));
  if (!polisSnap.exists()) throw new Error('Polis não encontrada.');
  if (polisSnap.data()?.tribunoUid) throw new Error('Esta Polis já tem um Tribuno.');

  if (await hasActiveElection('polisId', input.polisId, 'tribuno')) {
    throw new Error('Já existe uma eleição de Tribuno em andamento para esta Polis.');
  }

  const eligibleVoterUids = await findSittingConselheiros(input.countryCode);

  const eleicaoRef = await addDoc(collection(db, 'eleicoes'), {
    type: 'tribuno',
    countryCode: input.countryCode,
    polisId: input.polisId,
    polisName: input.polisName,
    status: 'candidatura_votacao',
    round: 1,
    openedByUid: input.openedByUid,
    openedByName: input.openedByName,
    openedAt: serverTimestamp(),
    closesAt: roundCloseTimestamp(),
    eligibleVoterUids,
    candidates: {},
    votesRound1: {},
    createdAt: serverTimestamp(),
  });

  const eligibleSnap = await getDocs(query(collection(db, 'users'), where('polisId', '==', input.polisId)));
  const eligibleCandidateUids = eligibleSnap.docs
    .filter((d) => {
      const data = d.data();
      return data.accountType !== 'merchant' && data.suspended !== true && isEligibleForTribuno(data.tier ?? '');
    })
    .map((d) => d.id);

  if (eligibleCandidateUids.length > 0) {
    await createNotificationsForUsers(eligibleCandidateUids, {
      title: 'Vaga de Tribuno aberta',
      message: `A Polis ${input.polisName} está com uma vaga de Tribuno em aberto — você é elegível. Acesse Eleições para se candidatar em até 7 dias.`,
      type: 'info',
    });
  }

  if (eligibleVoterUids.length > 0) {
    await createNotificationsForUsers(eligibleVoterUids, {
      title: 'Eleição de Tribuno aberta',
      message: `Uma eleição de Tribuno foi aberta para ${input.polisName}. Vote em Eleições assim que houver candidatos.`,
      type: 'alert',
    });
  }

  return eleicaoRef.id;
}

interface OpenConselhoInput {
  countryCode: string;
  openedByUid: string;
  openedByName: string;
}

/**
 * Abre eleição para uma nova cadeira do Conselho Nacional (Art. IV) —
 * disparável por qualquer Conselheiro/admin do país quando
 * `assentos(país) > Conselheiros assentados`. Ao contrário de Tribuno,
 * qualquer membro elegível do país inteiro (não só de uma Polis) pode se
 * candidatar.
 */
export async function openConselhoElection(input: OpenConselhoInput): Promise<string> {
  if (await hasActiveElection('countryCode', input.countryCode, 'conselho')) {
    throw new Error('Já existe uma eleição de Conselheiro em andamento para este país.');
  }

  const eligibleVoterUids = await findSittingConselheiros(input.countryCode);

  const eleicaoRef = await addDoc(collection(db, 'eleicoes'), {
    type: 'conselho',
    countryCode: input.countryCode,
    polisId: null,
    polisName: null,
    status: 'candidatura_votacao',
    round: 1,
    openedByUid: input.openedByUid,
    openedByName: input.openedByName,
    openedAt: serverTimestamp(),
    closesAt: roundCloseTimestamp(),
    eligibleVoterUids,
    candidates: {},
    votesRound1: {},
    createdAt: serverTimestamp(),
  });

  const eligibleSnap = await getDocs(query(collection(db, 'users'), where('countryCode', '==', input.countryCode)));
  const eligibleCandidateUids = eligibleSnap.docs
    .filter((d) => {
      const data = d.data();
      return (
        data.accountType !== 'merchant' &&
        data.suspended !== true &&
        data.conselheiro !== true &&
        isEligibleForConselho(data.tier ?? '')
      );
    })
    .map((d) => d.id);

  if (eligibleCandidateUids.length > 0) {
    await createNotificationsForUsers(eligibleCandidateUids, {
      title: 'Vaga no Conselho aberta',
      message: 'Uma nova cadeira do Conselho Nacional foi aberta no seu país — você é elegível. Acesse Eleições para se candidatar em até 7 dias.',
      type: 'info',
    });
  }

  if (eligibleVoterUids.length > 0) {
    await createNotificationsForUsers(eligibleVoterUids, {
      title: 'Eleição de Conselheiro aberta',
      message: 'Uma nova cadeira do Conselho foi aberta. Vote em Eleições assim que houver candidatos.',
      type: 'alert',
    });
  }

  return eleicaoRef.id;
}

/**
 * Eleição do Rex (Carta, Art. II) — "da mesma forma que elegeria um
 * Conselheiro para uma cadeira nova": candidatura só entre os próprios
 * Conselheiros em exercício, votada por eles mesmos, vence quem tiver mais
 * votos (`evaluateConselhoRound1`, sem exigência de maioria nem 2º turno).
 * Cobre tanto a eleição anual obrigatória quanto a reposição por vacância —
 * o app não distingue as duas nem rastreia "restante do mandato anual"; cada
 * eleição resolvida abre um mandato novo de 1 ano (limitação documentada no
 * checklist).
 */
export async function openRexElection(input: OpenConselhoInput): Promise<string> {
  if (await hasActiveElection('countryCode', input.countryCode, 'rex')) {
    throw new Error('Já existe uma eleição de Rex em andamento para este país.');
  }

  const eligibleVoterUids = await findSittingConselheiros(input.countryCode);
  if (eligibleVoterUids.length === 0) {
    throw new Error('É preciso ao menos 1 Conselheiro em exercício pra eleger um Rex.');
  }

  const eleicaoRef = await addDoc(collection(db, 'eleicoes'), {
    type: 'rex',
    countryCode: input.countryCode,
    polisId: null,
    polisName: null,
    status: 'candidatura_votacao',
    round: 1,
    openedByUid: input.openedByUid,
    openedByName: input.openedByName,
    openedAt: serverTimestamp(),
    closesAt: roundCloseTimestamp(),
    eligibleVoterUids,
    candidates: {},
    votesRound1: {},
    createdAt: serverTimestamp(),
  });

  await createNotificationsForUsers(eligibleVoterUids, {
    title: 'Eleição de Rex aberta',
    message: 'Uma eleição de Rex foi aberta no seu país — candidatura só entre Conselheiros em exercício. Acesse Eleições em até 7 dias.',
    type: 'alert',
  });

  return eleicaoRef.id;
}

/**
 * Vacância total do Conselho (Art. IV) — quando um país fica com ZERO
 * Conselheiros em exercício, não há ninguém pra eleger o substituto pelo
 * processo normal. Voto popular direto: todo membro elegível do país vota E
 * pode se candidatar (roster amplo, não só Conselheiros). O vencedor exige
 * ratificação do Dominatium (`ratifyPopularElection`) antes de tomar posse —
 * como o país não tem Rex nem Conselheiro (é por isso que isto existe), a
 * ratificação cabe a qualquer admin via AdminPanel.
 */
export async function openConselhoPopularElection(input: OpenConselhoInput): Promise<string> {
  if (await hasActiveElection('countryCode', input.countryCode, 'conselho')) {
    throw new Error('Já existe uma eleição de Conselheiro em andamento para este país.');
  }

  const eligibleSnap = await getDocs(query(collection(db, 'users'), where('countryCode', '==', input.countryCode)));
  const eligibleVoterUids = eligibleSnap.docs
    .filter((d) => {
      const data = d.data();
      return data.accountType !== 'merchant' && data.suspended !== true && isEligibleForConselho(data.tier ?? '');
    })
    .map((d) => d.id);

  if (eligibleVoterUids.length === 0) {
    throw new Error('Nenhum membro elegível encontrado neste país pro voto popular.');
  }

  const eleicaoRef = await addDoc(collection(db, 'eleicoes'), {
    type: 'conselho',
    popularVote: true,
    countryCode: input.countryCode,
    polisId: null,
    polisName: null,
    status: 'candidatura_votacao',
    round: 1,
    openedByUid: input.openedByUid,
    openedByName: input.openedByName,
    openedAt: serverTimestamp(),
    closesAt: roundCloseTimestamp(),
    eligibleVoterUids,
    candidates: {},
    votesRound1: {},
    createdAt: serverTimestamp(),
  });

  await createNotificationsForUsers(eligibleVoterUids, {
    title: 'Vacância total do Conselho — voto popular',
    message: 'O Conselho do seu país está totalmente vago. Qualquer membro elegível pode se candidatar e votar diretamente. Acesse Eleições em até 7 dias.',
    type: 'critical',
  });

  return eleicaoRef.id;
}

/**
 * Ratificação do Dominatium sobre o vencedor do voto popular (item 3-4).
 * Reprovado: a Carta prevê impedir o candidato por 3 meses e reabrir o
 * processo automaticamente — v1 só registra a reprovação e libera reabertura
 * manual (`openConselhoPopularElection` de novo); o impedimento de 3 meses
 * fica pendente, exigiria checar essa janela em toda candidatura do app.
 */
export async function ratifyPopularElection(eleicaoId: string, adminUid: string, approved: boolean, note?: string): Promise<void> {
  const eleicaoRef = doc(db, 'eleicoes', eleicaoId);
  const snap = await getDoc(eleicaoRef);
  if (!snap.exists()) throw new Error('Eleição não encontrada.');
  const eleicao = { id: snap.id, ...(snap.data() as Omit<Eleicao, 'id'>) };

  if (eleicao.status !== 'aguardando_ratificacao' || !eleicao.resolution) {
    throw new Error('Esta eleição não está aguardando ratificação.');
  }

  if (approved) {
    const winnerTier = eleicao.candidates?.[eleicao.resolution.winnerUid]?.tier ?? '';
    await grantConselheiro(eleicao.resolution.winnerUid, eleicao.countryCode, eleicao.resolution.winnerName, winnerTier, 'voto_popular', eleicaoId);
    await updateDoc(eleicaoRef, { status: 'resolvida', ratifiedByUid: adminUid, ratifiedAt: serverTimestamp() });
    await createNotificationsForUsers([eleicao.resolution.winnerUid], {
      title: 'Eleição popular ratificada',
      message: 'Sua eleição por voto popular foi ratificada pelo Dominatium — você já é Conselheiro.',
      type: 'success',
    });
  } else {
    await updateDoc(eleicaoRef, {
      status: 'resolvida',
      ratifiedByUid: adminUid,
      ratifiedAt: serverTimestamp(),
      ratificationRejectedReason: note?.trim() || 'Não especificado',
      resolution: null,
    });
    await createNotificationsForUsers(eleicao.eligibleVoterUids, {
      title: 'Eleição popular reprovada',
      message: `O Dominatium reprovou o resultado do voto popular. Abra um novo processo quando apropriado.`,
      type: 'alert',
    });
  }
}

interface RegisterCandidacyInput {
  uid: string;
  name: string;
  tier: string;
  nominatedByUid?: string;
  nominatedByName?: string;
}

/** Autocandidatura, ou indicação por um Conselheiro votante (só Tribuno, Art. V). */
export async function registerCandidacy(eleicaoId: string, input: RegisterCandidacyInput): Promise<void> {
  const eleicaoRef = doc(db, 'eleicoes', eleicaoId);

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(eleicaoRef);
    if (!snap.exists()) throw new Error('Eleição não encontrada.');
    const eleicao = snap.data() as Eleicao;

    if (eleicao.status !== 'candidatura_votacao') {
      throw new Error('As candidaturas para esta eleição já foram encerradas.');
    }
    const closesAt = eleicao.closesAt as Timestamp;
    if (Timestamp.now().toMillis() >= closesAt.toMillis()) {
      throw new Error('O prazo de candidatura já expirou.');
    }
    if (eleicao.candidates?.[input.uid]) {
      return; // já candidato — idempotente
    }
    if (input.nominatedByUid) {
      if (eleicao.type !== 'tribuno') {
        throw new Error('Indicação por Conselheiro só é permitida na eleição de Tribuno.');
      }
      if (!eleicao.eligibleVoterUids.includes(input.nominatedByUid)) {
        throw new Error('Só um Conselheiro votante desta eleição pode indicar um candidato.');
      }
    }

    transaction.update(eleicaoRef, {
      [`candidates.${input.uid}`]: {
        uid: input.uid,
        name: input.name,
        tier: input.tier,
        nominatedByUid: input.nominatedByUid ?? null,
        nominatedByName: input.nominatedByName ?? null,
        registeredAt: serverTimestamp(),
      },
    });
  });

  if (input.nominatedByUid) {
    await createNotificationsForUsers([input.uid], {
      title: 'Você foi indicado a Tribuno',
      message: `${input.nominatedByName ?? 'Um Conselheiro'} indicou você para uma eleição de Tribuno. Acesse Eleições para ver os detalhes.`,
      type: 'info',
    });
  }
}

interface CastVoteResult {
  resolved: boolean;
  resolution?: EleicaoResolution;
}

/**
 * Cédula "secreta na interface" (sigilo real exigiria apuração fora do
 * alcance do cliente — ver FEATURES_CARTA_INSTITUCIONAL.md §3). Um voto por
 * Conselheiro por turno, não pode ser trocado. Conselheiro que é ele mesmo
 * candidato se abstém por impedimento (Art. IV/V). Resolve antecipadamente
 * só quando `eleicaoEngine.ts` considerar seguro (maioria absoluta do
 * roster inteiro para Tribuno 1º turno, ou "todos já votaram" nos demais
 * casos) — do contrário fica pendente até `resolveEleicaoIfDue`.
 */
export async function castVote(eleicaoId: string, voterUid: string, choice: string): Promise<CastVoteResult> {
  const eleicaoRef = doc(db, 'eleicoes', eleicaoId);

  const result = await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(eleicaoRef);
    if (!snap.exists()) throw new Error('Eleição não encontrada.');
    const eleicao = snap.data() as Eleicao;

    if (eleicao.status === 'resolvida' || eleicao.status === 'empate_pendente_sorteio') {
      return { resolved: true, resolution: eleicao.resolution };
    }
    if (eleicao.status !== 'candidatura_votacao' && eleicao.status !== 'segundo_turno') {
      return { resolved: false };
    }
    if (!eleicao.eligibleVoterUids.includes(voterUid)) {
      throw new Error('Você não integra o Conselho votante desta eleição.');
    }
    if (eleicao.candidates?.[voterUid]) {
      throw new Error('Conselheiros candidatos se abstêm por impedimento (Art. IV/V).');
    }

    const round = eleicao.round;
    const votesField = round === 1 ? 'votesRound1' : 'votesRound2';
    const existingVotes = (round === 1 ? eleicao.votesRound1 : eleicao.votesRound2) ?? {};
    if (existingVotes[voterUid]) {
      return { resolved: false };
    }

    const candidatePool = round === 1 ? Object.keys(eleicao.candidates ?? {}) : eleicao.round2CandidateUids ?? [];
    if (choice !== ABSTENCAO && !candidatePool.includes(choice)) {
      throw new Error('Candidato inválido para esta votação.');
    }

    const updatedVotes = { ...existingVotes, [voterUid]: choice };
    const update: Record<string, unknown> = { [`${votesField}.${voterUid}`]: choice };

    const outcome =
      eleicao.type === 'tribuno' && round === 1
        ? evaluateTribunoRound1(candidatePool, updatedVotes, eleicao.eligibleVoterUids, false)
        : round === 1
        ? evaluateConselhoRound1(candidatePool, updatedVotes, eleicao.eligibleVoterUids, false)
        : evaluateRound2(candidatePool, updatedVotes, eleicao.eligibleVoterUids, false);

    if (outcome.kind === 'winner') {
      const winnerName = eleicao.candidates?.[outcome.winnerUid]?.name ?? 'Candidato';
      const resolution: EleicaoResolution = { winnerUid: outcome.winnerUid, winnerName, decidedBy: outcome.decidedBy };
      // Vacância total (Art. IV): voto popular exige ratificação do Dominatium antes da posse — não toma posse sozinho.
      update.status = eleicao.popularVote ? 'aguardando_ratificacao' : 'resolvida';
      update.resolution = resolution;
      update.resolvedAt = serverTimestamp();
      update.resolvedByUid = voterUid;
      transaction.update(eleicaoRef, update);
      return { resolved: true, resolution };
    }

    transaction.update(eleicaoRef, update);
    return { resolved: false };
  });

  if (result.resolved && result.resolution) {
    await applyEleicaoResolution(eleicaoId);
  }

  return result;
}

interface ResolveResult {
  changed: boolean;
}

/**
 * Dispara a apuração quando `closesAt` já passou — não há Cloud Functions
 * neste repo, então isso precisa ser chamado reativamente (ver
 * `Eleicoes.tsx`/`AdminPanel.tsx`), sempre restrito a admin (regra do
 * Firestore só aceita essa transição vinda de um admin, ver `firestore.rules`
 * — do contrário a eleição fica travada sem ninguém com permissão de aplicar
 * o resultado). Idempotente: chamar de novo numa eleição já resolvida é
 * inofensivo.
 */
export async function resolveEleicaoIfDue(eleicaoId: string, triggeredByUid: string): Promise<ResolveResult> {
  const eleicaoRef = doc(db, 'eleicoes', eleicaoId);

  const result = await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(eleicaoRef);
    if (!snap.exists()) throw new Error('Eleição não encontrada.');
    const eleicao = snap.data() as Eleicao;

    if (eleicao.status === 'resolvida' || eleicao.status === 'empate_pendente_sorteio') {
      return { changed: false };
    }
    const closesAt = eleicao.closesAt as Timestamp;
    if (Timestamp.now().toMillis() < closesAt.toMillis()) {
      return { changed: false };
    }

    const round = eleicao.round;
    const candidatePool = round === 1 ? Object.keys(eleicao.candidates ?? {}) : eleicao.round2CandidateUids ?? [];
    const votes = (round === 1 ? eleicao.votesRound1 : eleicao.votesRound2) ?? {};

    const outcome =
      eleicao.type === 'tribuno' && round === 1
        ? evaluateTribunoRound1(candidatePool, votes, eleicao.eligibleVoterUids, true)
        : round === 1
        ? evaluateConselhoRound1(candidatePool, votes, eleicao.eligibleVoterUids, true)
        : evaluateRound2(candidatePool, votes, eleicao.eligibleVoterUids, true);

    if (outcome.kind === 'winner') {
      const winnerName = eleicao.candidates?.[outcome.winnerUid]?.name ?? 'Candidato';
      transaction.update(eleicaoRef, {
        status: eleicao.popularVote ? 'aguardando_ratificacao' : 'resolvida',
        resolution: { winnerUid: outcome.winnerUid, winnerName, decidedBy: outcome.decidedBy },
        resolvedAt: serverTimestamp(),
        resolvedByUid: triggeredByUid,
      });
      return { changed: true };
    }

    if (outcome.kind === 'go_to_round2') {
      transaction.update(eleicaoRef, {
        status: 'segundo_turno',
        round: 2,
        round2CandidateUids: outcome.candidateUids,
        votesRound2: {},
        closesAt: roundCloseTimestamp(),
      });
      return { changed: true };
    }

    if (outcome.kind === 'tie_draw_needed') {
      transaction.update(eleicaoRef, {
        status: 'empate_pendente_sorteio',
        tiedCandidateUids: outcome.candidateUids,
      });
      return { changed: true };
    }

    // Prazo vencido sem candidatos (ninguém se candidatou) — fica pendente,
    // exige decisão institucional manual, não se resolve sozinho.
    return { changed: false };
  });

  if (result.changed) {
    await applyEleicaoResolution(eleicaoId);
  }

  return result;
}

/**
 * Sorteio público e auditável (Art. IV/V) — a única aproximação viável sem
 * backend: o sorteio roda no cliente do admin que aciona, mas o conjunto de
 * empatados, o autor e o horário ficam gravados no documento, permitindo
 * auditoria posterior (não é criptograficamente à prova de um admin
 * malicioso, ver FEATURES_CARTA_INSTITUCIONAL.md §3, mesma limitação do
 * sigilo de voto).
 */
export async function triggerPublicDraw(eleicaoId: string, adminUid: string): Promise<{ winnerUid: string }> {
  const eleicaoRef = doc(db, 'eleicoes', eleicaoId);

  const result = await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(eleicaoRef);
    if (!snap.exists()) throw new Error('Eleição não encontrada.');
    const eleicao = snap.data() as Eleicao;

    if (eleicao.status !== 'empate_pendente_sorteio') {
      throw new Error('Esta eleição não está com empate pendente de sorteio.');
    }
    const tied = eleicao.tiedCandidateUids ?? [];
    if (tied.length === 0) throw new Error('Não há candidatos empatados registrados.');

    const idx = Math.floor(Math.random() * tied.length);
    const winnerUid = tied[idx];
    const winnerName = eleicao.candidates?.[winnerUid]?.name ?? 'Candidato';

    transaction.update(eleicaoRef, {
      status: 'resolvida',
      resolution: { winnerUid, winnerName, decidedBy: 'draw' },
      resolvedAt: serverTimestamp(),
      resolvedByUid: adminUid,
      drawnBy: adminUid,
      drawnAt: serverTimestamp(),
      drawSeed: idx,
    });

    return { winnerUid };
  });

  await applyEleicaoResolution(eleicaoId);
  return result;
}

/**
 * Efeitos best-effort pós-transação (mesmo padrão de `spendFromNationalPot`
 * chamado depois de `approveNationalMintRequest`): aplica o vencedor
 * (`assignTribuno`/`grantConselheiro`, reaproveitados como já existem) e
 * notifica. Nunca lançado dentro da transação de resolução — evita reter o
 * lock da transação em chamadas de rede extras.
 */
async function applyEleicaoResolution(eleicaoId: string): Promise<void> {
  const snap = await getDoc(doc(db, 'eleicoes', eleicaoId));
  if (!snap.exists()) return;
  const eleicao = { id: snap.id, ...(snap.data() as Omit<Eleicao, 'id'>) };

  if (eleicao.status === 'segundo_turno') {
    const candidateNames = (eleicao.round2CandidateUids ?? [])
      .map((uid) => eleicao.candidates?.[uid]?.name)
      .filter((name): name is string => Boolean(name));
    await createNotificationsForUsers([...eleicao.eligibleVoterUids, ...(eleicao.round2CandidateUids ?? [])], {
      title: '2º turno aberto',
      message: `Sem maioria no 1º turno${eleicao.type === 'tribuno' ? ` de ${eleicao.polisName}` : ''}. 2º turno entre ${candidateNames.join(' e ')} — vote em até 7 dias.`,
      type: 'alert',
    });
    return;
  }

  if (eleicao.status === 'empate_pendente_sorteio') {
    await createNotificationsForUsers(eleicao.eligibleVoterUids, {
      title: 'Empate — sorteio pendente',
      message: `A votação${eleicao.type === 'tribuno' ? ` de ${eleicao.polisName}` : ''} terminou empatada. Um admin decidirá por sorteio público.`,
      type: 'alert',
    });
    return;
  }

  if (eleicao.status === 'aguardando_ratificacao' && eleicao.resolution) {
    // Vacância total (Art. IV, item 3): voto popular não toma posse sozinho — precisa de
    // ratificação do Dominatium. Sem Rex nem Conselheiro no país (é por isso que a eleição existe),
    // a decisão cabe a qualquer admin via AdminPanel.
    return;
  }

  if (eleicao.status === 'resolvida' && eleicao.resolution) {
    const { winnerUid, winnerName } = eleicao.resolution;

    try {
      if (eleicao.type === 'tribuno' && eleicao.polisId) {
        const winnerTier = eleicao.candidates?.[winnerUid]?.tier ?? '';
        await assignTribuno(eleicao.polisId, winnerUid, winnerName, eleicao.countryCode, eleicao.polisName ?? '', winnerTier, 'eleicao', eleicaoId);
      } else if (eleicao.type === 'conselho') {
        const winnerTier = eleicao.candidates?.[winnerUid]?.tier ?? '';
        await grantConselheiro(winnerUid, eleicao.countryCode, winnerName, winnerTier, 'eleicao', eleicaoId);
      } else if (eleicao.type === 'rex') {
        const winnerTier = eleicao.candidates?.[winnerUid]?.tier ?? '';
        const previousRexUid = await findSittingRex(eleicao.countryCode);
        await grantRex(winnerUid, eleicao.countryCode, winnerName, winnerTier, previousRexUid ?? undefined, 'eleicao', eleicaoId);
      }
    } catch (error) {
      console.error('Eleição resolvida, mas falha ao aplicar o vencedor:', error);
    }

    const audience = new Set<string>([...(eleicao.eligibleVoterUids ?? []), ...Object.keys(eleicao.candidates ?? {})]);
    await createNotificationsForUsers(Array.from(audience), {
      title: 'Eleição resolvida',
      message:
        eleicao.type === 'tribuno'
          ? `${winnerName} foi eleito(a) Tribuno de ${eleicao.polisName}.`
          : eleicao.type === 'rex'
          ? `${winnerName} foi eleito(a) Rex do reino.`
          : `${winnerName} foi eleito(a) para o Conselho Nacional.`,
      type: 'success',
    });
  }
}
