/**
 * Desde que a TYTO.club-API passou a gravar TODA movimentação também no Ledger
 * Central, a mesma movimentação aparece nas duas fontes do Extrato: a linha de
 * `transactions` (backend) e a entrada `ledger`. A linha do backend aponta para
 * a entrada pelo `metadata.ledgerTransactionId`; quando essa entrada veio junto,
 * fica só a do Ledger (a fonte auditável).
 */
export function dropMirroredTransactions<T extends { metadata?: { ledgerTransactionId?: unknown } }>(
  backendTransactions: T[],
  ledgerEntryIds: Iterable<string>
): T[] {
  const ledgerIds = new Set(ledgerEntryIds);
  return backendTransactions.filter((tx) => {
    const linked = tx.metadata?.ledgerTransactionId;
    return !(typeof linked === 'string' && ledgerIds.has(linked));
  });
}
