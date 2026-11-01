import type { EconomyTransaction } from './economyService';
import { SYSTEM_BURN, SYSTEM_MINT, type LedgerEntry } from '../types/ledger';
import type { StatementEntry } from '../types/statement';

function toDateFromBackendTimestamp(raw: EconomyTransaction['timestamp']): Date | null {
  if (!raw) return null;
  const seconds = raw.seconds ?? raw._seconds;
  if (typeof seconds !== 'number') return null;
  return new Date(seconds * 1000);
}

function toDateFromLedgerTimestamp(raw: unknown): Date | null {
  if (raw && typeof raw === 'object' && 'toDate' in raw && typeof (raw as { toDate: unknown }).toDate === 'function') {
    return (raw as { toDate: () => Date }).toDate();
  }
  return null;
}

/**
 * Normaliza uma linha do extrato do backend externo (`getTransactions()`,
 * ver `docs/DRACMAS.md` seção 1) pro formato único do Extrato Auditável, já
 * do ponto de vista de `myUid` (o sinal do valor já reflete crédito/débito
 * pra essa pessoa específica).
 */
export function normalizeEconomyTransaction(tx: EconomyTransaction, myUid: string): StatementEntry {
  const date = toDateFromBackendTimestamp(tx.timestamp);

  switch (tx.type) {
    case 'transfer': {
      const isIncoming = tx.toId === myUid;
      return {
        id: `backend-${tx.id}`,
        date,
        visualType: 'TRANSFER',
        category: isIncoming ? 'receita' : 'despesa',
        signedAmount: isIncoming ? tx.amount : -tx.amount,
        reason: tx.description || (isIncoming ? 'Transferência recebida' : 'Transferência enviada'),
        authority: isIncoming ? tx.fromName || 'Membro' : 'Você mesmo',
        source: 'backend',
      };
    }
    case 'purchase':
      return {
        id: `backend-${tx.id}`,
        date,
        visualType: 'TRANSFER',
        category: 'despesa',
        signedAmount: -tx.amount,
        reason: tx.description || 'Compra no Mercado',
        authority: 'Você mesmo',
        source: 'backend',
      };
    case 'maintenance_fee':
      return {
        id: `backend-${tx.id}`,
        date,
        visualType: 'TAX',
        category: 'despesa',
        signedAmount: -tx.amount,
        reason: tx.description || 'Taxa mensal de manutenção',
        authority: 'Sistema (cobrança automática)',
        source: 'backend',
      };
    case 'mission_reward':
      return {
        id: `backend-${tx.id}`,
        date,
        visualType: 'REWARD',
        category: 'receita',
        signedAmount: tx.amount,
        reason: tx.description || 'Recompensa por missão concluída',
        authority: 'Sistema · missão concluída',
        source: 'backend',
        auditLink: tx.missionId
          ? { kind: 'mission', id: tx.missionId, fallback: { title: tx.description, rewardDracmas: tx.amount } }
          : undefined,
      };
    case 'mission_pool':
      return {
        id: `backend-${tx.id}`,
        date,
        visualType: 'TRANSFER',
        category: 'investimento',
        signedAmount: -tx.amount,
        reason: tx.description || 'Reserva de recompensa ao criar missão',
        authority: 'Você mesmo · líder de missão',
        source: 'backend',
        auditLink: tx.missionId
          ? { kind: 'mission', id: tx.missionId, fallback: { title: tx.description, rewardDracmas: tx.amount } }
          : undefined,
      };
    default:
      return {
        id: `backend-${tx.id}`,
        date,
        visualType: 'TRANSFER',
        category: 'despesa',
        signedAmount: -tx.amount,
        reason: tx.description || 'Movimentação não classificada',
        authority: 'Sistema',
        source: 'backend',
      };
  }
}

/**
 * Normaliza uma entrada do Ledger da CMT (`ledger`, ver `docs/LEDGER_CMT.md`)
 * pro formato único do Extrato, do ponto de vista de `myUid`. Assume que a
 * entrada já foi filtrada por `getMemberLedgerEntries(myUid)` — ou seja,
 * `myUid` é sempre `origin` ou `destination` dela.
 */
/**
 * Entradas gravadas pela TYTO.club-API (doação, duelo, compra, taxa, missão,
 * migração) não passam por Conselheiro nem CMT: quem autoriza é o próprio
 * membro ou uma regra automática (`authorizedBy: "SYSTEM:..."`).
 */
const API_SOURCE_TYPES = new Set(['transfer', 'purchase', 'monthly_fee', 'duel', 'signup', 'community_migration']);

function apiAuthority(entry: LedgerEntry): string | null {
  if (entry.authorizedBy?.startsWith('SYSTEM:')) return 'Sistema (regra automática)';
  if (entry.origin?.startsWith('MISSION:')) return 'Sistema (conclusão de missão)';
  if (entry.sourceRef && API_SOURCE_TYPES.has(entry.sourceRef.type)) return 'Membro (própria carteira)';
  if (entry.sourceRef?.type === 'mission' && entry.destination?.startsWith('MISSION:')) return 'Membro (própria carteira)';
  return null;
}

export function normalizeLedgerEntry(entry: LedgerEntry, myUid: string): StatementEntry {
  const isCredit = entry.destination === myUid;
  const automaticAuthority = apiAuthority(entry);
  const date = toDateFromLedgerTimestamp(entry.timestamp);
  // O "auditar" do Extrato abre missão ou contestação; as origens da API (doação, duelo…) não têm tela própria.
  const auditLink =
    entry.sourceRef && !API_SOURCE_TYPES.has(entry.sourceRef.type)
      ? { kind: entry.sourceRef.type, id: entry.sourceRef.id }
      : undefined;

  if (entry.type === 'BURN') {
    return {
      id: `ledger-${entry.id}`,
      date,
      visualType: 'BURN',
      category: 'despesa',
      signedAmount: -entry.amount,
      reason: entry.reason,
      authority: automaticAuthority ?? 'Conselheiro (decisão do Conselho)',
      source: 'ledger',
      auditLink,
    };
  }

  if (entry.type === 'REWARD') {
    return {
      id: `ledger-${entry.id}`,
      date,
      visualType: 'REWARD',
      category: isCredit ? 'receita' : 'despesa',
      signedAmount: isCredit ? entry.amount : -entry.amount,
      reason: entry.reason,
      authority: automaticAuthority ?? 'Conselheiro (aprovação da CMT)',
      source: 'ledger',
      auditLink,
    };
  }

  const authority =
    automaticAuthority ??
    (entry.origin === SYSTEM_MINT
      ? 'Representante do Dominatium (emissão)'
      : entry.destination === SYSTEM_BURN
        ? 'Conselheiro (decisão do Conselho)'
        : 'Conselheiro (aprovação da CMT)');

  return {
    id: `ledger-${entry.id}`,
    date,
    visualType: entry.type,
    category: isCredit ? 'receita' : 'despesa',
    signedAmount: isCredit ? entry.amount : -entry.amount,
    reason: entry.reason,
    authority,
    source: 'ledger',
    auditLink,
  };
}

export function sortStatementEntriesDesc(entries: StatementEntry[]): StatementEntry[] {
  return [...entries].sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));
}
