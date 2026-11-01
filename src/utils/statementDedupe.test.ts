import { describe, expect, it } from 'vitest';
import { dropMirroredTransactions } from './statementDedupe';

describe('dropMirroredTransactions', () => {
  it('remove a linha do backend que espelha uma entrada do Ledger já carregada', () => {
    const backend = [
      { id: 'a', metadata: { ledgerTransactionId: 'LDG-000000001' } },
      { id: 'b', metadata: { ledgerTransactionId: 'LDG-000000002' } },
      { id: 'c' },
    ];

    const result = dropMirroredTransactions(backend, ['LDG-000000001']);

    expect(result.map((tx) => tx.id)).toEqual(['b', 'c']);
  });

  it('mantém tudo quando o Ledger não carregou (falha de leitura)', () => {
    const backend = [{ id: 'a', metadata: { ledgerTransactionId: 'LDG-000000001' } }];

    expect(dropMirroredTransactions(backend, [])).toHaveLength(1);
  });
});
