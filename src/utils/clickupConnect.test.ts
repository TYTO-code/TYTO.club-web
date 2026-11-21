import { describe, expect, it } from 'vitest';
import type { ClickUpConnectSuggestion } from '../services/clickupService';
import { prefillFromSuggestion, suggestionNotice } from './clickupConnect';

const list: ClickUpConnectSuggestion = { kind: 'list', id: '901300000123', nome: 'Sprint', workspaceId: '9013000001', listId: '901300000123' };
const folder: ClickUpConnectSuggestion = { kind: 'folder', id: '901316102340', nome: null, workspaceId: '90132881122', listId: null };

describe('conexão do ClickUp a partir do /gerente', () => {
  it('preenche só o que está vazio', () => {
    expect(prefillFromSuggestion({ list: '', workspace: '' }, list)).toEqual({ list: '901300000123', workspace: '9013000001' });
    expect(prefillFromSuggestion({ list: '555', workspace: '' }, list)).toEqual({ list: '555', workspace: '9013000001' });
    expect(prefillFromSuggestion({ list: '', workspace: '' }, folder)).toEqual({ list: '', workspace: '90132881122' });
    expect(prefillFromSuggestion({ list: 'x', workspace: 'y' }, null)).toEqual({ list: 'x', workspace: 'y' });
  });

  it('o aviso diz o que falta', () => {
    expect(suggestionNotice(list)).toContain('falta autorizar');
    expect(suggestionNotice(folder)).toContain('informe a lista');
    expect(suggestionNotice(list)).toContain('"Sprint"');
  });
});
