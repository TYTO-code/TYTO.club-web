import { describe, expect, it } from 'vitest';
import type { ClickUpImportPreview } from '../types/gerente';
import { availableMembers, importSummary, initialChoices, toLinks } from './clickupImport';

const preview: ClickUpImportPreview = {
  ref: { kind: 'list', id: '901300000123', nome: 'Sprint', niveis: { workspaceId: '9013000001', spaceId: null, folderId: null, listId: '901300000123' } },
  conectado: true,
  avisos: [],
  pessoas: [
    { clickupUserId: '101', username: 'ana', email: 'an•••@exemplo.com', status: 'sugerido', uid: 'ana', nome: 'Ana', motivo: 'email_conta' },
    { clickupUserId: '102', username: 'bia', email: null, status: 'sem_correspondencia', uid: null, nome: null, motivo: null },
    { clickupUserId: '103', username: 'caio', email: null, status: 'vinculado', uid: 'caio', nome: 'Caio', motivo: null },
    { clickupUserId: '104', username: 'x', email: null, status: 'em_uso', uid: null, nome: null, motivo: null },
  ],
  membrosSemVinculo: [
    { uid: 'ana', nome: 'Ana' },
    { uid: 'bia', nome: 'Bia' },
  ],
};

describe('importação do ClickUp por link', () => {
  it('começa com as sugestões marcadas', () => {
    expect(initialChoices(preview)).toEqual({ '101': 'ana' });
  });

  it('não oferece o mesmo membro para duas pessoas', () => {
    expect(availableMembers(preview, { '101': 'ana' }, '102').map((m) => m.uid)).toEqual(['bia']);
    expect(availableMembers(preview, { '101': 'ana' }, '101').map((m) => m.uid)).toEqual(['ana', 'bia']);
  });

  it('manda só escolhas válidas, cada membro uma vez', () => {
    expect(toLinks(preview, { '101': 'ana', '102': 'bia' })).toEqual([
      { uid: 'ana', clickupUserId: '101' },
      { uid: 'bia', clickupUserId: '102' },
    ]);
    // desmarcada, pessoa já ligada, em uso, membro de fora e repetição ficam de fora
    expect(toLinks(preview, { '101': '', '103': 'bia', '104': 'bia', '102': 'zeca' })).toEqual([]);
    expect(toLinks(preview, { '101': 'ana', '102': 'ana' })).toEqual([{ uid: 'ana', clickupUserId: '101' }]);
  });

  it('resume a prévia', () => {
    expect(importSummary(preview)).toEqual({ sugeridos: 1, vinculados: 1, semPar: 1, emUso: 1 });
  });
});
