import { ABSTENCAO } from '../types/eleicao';

export type RoundOutcome =
  | { kind: 'winner'; winnerUid: string; decidedBy: 'round1_majority' | 'round1_plurality' | 'round2' }
  | { kind: 'go_to_round2'; candidateUids: string[] }
  | { kind: 'tie_draw_needed'; candidateUids: string[] }
  | { kind: 'still_open' };

function tallyVotes(candidateUids: string[], votes: Record<string, string>): Record<string, number> {
  const counts: Record<string, number> = {};
  candidateUids.forEach((uid) => {
    counts[uid] = 0;
  });
  Object.values(votes).forEach((choice) => {
    if (choice !== ABSTENCAO && choice in counts) counts[choice] += 1;
  });
  return counts;
}

function countNonAbstaining(votes: Record<string, string>): number {
  return Object.values(votes).filter((choice) => choice !== ABSTENCAO).length;
}

/** Agrupa candidatos por contagem de votos, do maior para o menor — cada grupo é um "lugar" (1º, 2º...). */
function groupByRankDesc(candidateUids: string[], counts: Record<string, number>): string[][] {
  const byCount = new Map<number, string[]>();
  candidateUids.forEach((uid) => {
    const count = counts[uid] ?? 0;
    const group = byCount.get(count) ?? [];
    group.push(uid);
    byCount.set(count, group);
  });
  return Array.from(byCount.entries())
    .sort(([a], [b]) => b - a)
    .map(([, uids]) => uids);
}

/**
 * Regra "vence quem tiver mais votos" (Art. IV 1º turno e Art. IV/V 2º
 * turno): sem candidatos não há o que resolver; um único candidato vence
 * sem contestação (não existe segundo turno com um único concorrente);
 * empate exato no 1º lugar vira sorteio.
 */
function pluralityOrTie(
  candidateUids: string[],
  counts: Record<string, number>,
  decidedBy: 'round1_plurality' | 'round2'
): RoundOutcome {
  if (candidateUids.length === 0) return { kind: 'still_open' };
  if (candidateUids.length === 1) return { kind: 'winner', winnerUid: candidateUids[0], decidedBy };

  const [topGroup] = groupByRankDesc(candidateUids, counts);
  if (topGroup.length === 1) return { kind: 'winner', winnerUid: topGroup[0], decidedBy };
  return { kind: 'tie_draw_needed', candidateUids: topGroup };
}

/**
 * Tribuno, Art. V: 1º turno exige mais de 50% dos votos NÃO-abstidos pra
 * vencer sem 2º turno.
 *
 * `isFinal=false` (voto sendo lançado, ainda dentro do prazo) só pode
 * resolver antecipadamente com uma verificação estritamente segura: contagem
 * maior que METADE DO ROSTER INTEIRO de votantes elegíveis (não só dos votos
 * já lançados) — esse limiar é inultrapassável não importa como os votos
 * restantes se distribuam. A regra literal da Carta (>50% dos NÃO-abstidos)
 * só é aplicada quando `isFinal=true`, porque esse denominador muda a cada
 * voto/abstenção e um líder parcial poderia ser alcançado depois.
 */
export function evaluateTribunoRound1(
  candidateUids: string[],
  votes: Record<string, string>,
  eligibleVoterUids: string[],
  isFinal: boolean
): RoundOutcome {
  const counts = tallyVotes(candidateUids, votes);

  const earlyWinner = candidateUids.find((uid) => (counts[uid] ?? 0) > eligibleVoterUids.length / 2);
  if (earlyWinner) return { kind: 'winner', winnerUid: earlyWinner, decidedBy: 'round1_majority' };

  if (!isFinal) return { kind: 'still_open' };

  if (candidateUids.length === 0) return { kind: 'still_open' };
  if (candidateUids.length === 1) return { kind: 'winner', winnerUid: candidateUids[0], decidedBy: 'round1_plurality' };

  const nonAbstaining = countNonAbstaining(votes);
  const majorityThreshold = Math.floor(nonAbstaining / 2) + 1;

  const groups = groupByRankDesc(candidateUids, counts);
  const [topGroup] = groups;

  if (topGroup.length === 1 && (counts[topGroup[0]] ?? 0) >= majorityThreshold) {
    return { kind: 'winner', winnerUid: topGroup[0], decidedBy: 'round1_majority' };
  }

  // Sem maioria: 2º turno entre os 2 mais votados — ou todos os empatados no
  // 1º lugar, se o empate já estiver lá; senão o 1º colocado + todos
  // empatados no 2º lugar (empate "no corte", Art. V).
  if (topGroup.length > 1) return { kind: 'go_to_round2', candidateUids: topGroup };
  const secondGroup = groups[1] ?? [];
  return { kind: 'go_to_round2', candidateUids: [...topGroup, ...secondGroup] };
}

/**
 * Conselho, Art. IV: vence quem tiver mais votos, sem exigência de maioria —
 * só empate exato no 1º lugar aciona 2º turno. Nunca resolve antecipadamente
 * (uma pluralidade parcial pode virar até o fechamento do prazo), exceto
 * quando todo o roster elegível já votou — nesse caso o resultado já está
 * matematicamente travado mesmo antes do prazo `closesAt`.
 */
export function evaluateConselhoRound1(
  candidateUids: string[],
  votes: Record<string, string>,
  eligibleVoterUids: string[],
  isFinal: boolean
): RoundOutcome {
  const everyoneVoted = Object.keys(votes).length >= eligibleVoterUids.length;
  if (!isFinal && !everyoneVoted) return { kind: 'still_open' };

  const counts = tallyVotes(candidateUids, votes);
  return pluralityOrTie(candidateUids, counts, 'round1_plurality');
}

/** 2º turno (Art. IV/V, texto idêntico nos dois artigos): mais votado vence, empate → sorteio. */
export function evaluateRound2(
  candidateUids: string[],
  votes: Record<string, string>,
  eligibleVoterUids: string[],
  isFinal: boolean
): RoundOutcome {
  const everyoneVoted = Object.keys(votes).length >= eligibleVoterUids.length;
  if (!isFinal && !everyoneVoted) return { kind: 'still_open' };

  const counts = tallyVotes(candidateUids, votes);
  return pluralityOrTie(candidateUids, counts, 'round2');
}
