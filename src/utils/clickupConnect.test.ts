import { describe, expect, it } from 'vitest';
import type { ClickUpConnectSuggestion } from '../services/clickupService';
import { connectTarget, prefillFromSuggestion, suggestionNotice, suggestionValue } from './clickupConnect';

const list: ClickUpConnectSuggestion = { kind: 'list', id: '901300000123', nome: 'Sprint', workspaceId: '9013000001', listId: '901300000123' };
const folder: ClickUpConnectSuggestion = { kind: 'folder', id: '901316102340', nome: null, workspaceId: '90132881122', listId: null };

describe('conexão do ClickUp a partir do /gerente', () => {
  it('preenche só o que está vazio', () => {
    expect(prefillFromSuggestion({ list: '', workspace: '' }, list)).toEqual({ list: '901300000123', workspace: '9013000001' });
    expect(prefillFromSuggestion({ list: '555', workspace: '' }, list)).toEqual({ list: '555', workspace: '9013000001' });
    expect(prefillFromSuggestion({ list: '', workspace: '' }, folder)).toEqual({
      list: 'https://app.clickup.com/90132881122/v/f/901316102340',
      workspace: '90132881122',
    });
    expect(prefillFromSuggestion({ list: 'x', workspace: 'y' }, null)).toEqual({ list: 'x', workspace: 'y' });
  });

  it('o aviso diz o que falta', () => {
    expect(suggestionNotice(list)).toContain('falta autorizar');
    expect(suggestionNotice(folder)).toContain('Todas as tasks');
    expect(suggestionNotice({ ...folder, workspaceId: null })).toContain('Cole o link');
    expect(suggestionNotice(list)).toContain('"Sprint"');
  });
});

describe('campo da conexão aceita link ou ID', () => {
  it('link vira url, número vira listId', () => {
    expect(connectTarget(' https://app.clickup.com/9013/v/s/9014 ')).toEqual({ url: 'https://app.clickup.com/9013/v/s/9014' });
    expect(connectTarget('901300000123')).toEqual({ listId: '901300000123' });
  });

  it('cadastro de space ou workspace vira link do nível', () => {
    expect(suggestionValue({ ...folder, kind: 'space', id: '90140000001' })).toBe('https://app.clickup.com/90132881122/v/s/90140000001');
    expect(suggestionValue({ kind: 'workspace', id: '90132884347', nome: null, workspaceId: '90132884347', listId: null })).toBe(
      'https://app.clickup.com/90132884347',
    );
    expect(suggestionValue({ ...folder, workspaceId: null })).toBe('');
  });
});
