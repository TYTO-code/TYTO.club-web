import { describe, expect, it } from 'vitest';
import { readClickUpRedirect, withoutClickUpRedirect } from './clickupAccounts';

describe('readClickUpRedirect', () => {
  it('lê a autorização da conta com o número de workspaces', () => {
    expect(readClickUpRedirect('?clickup=authorized&workspaces=6')).toEqual({ status: 'authorized', workspaces: 6 });
    expect(readClickUpRedirect('?clickup=authorized&workspaces=x')).toEqual({ status: 'authorized', workspaces: 0 });
  });

  it('lê conexão de projeto e erro com mensagem', () => {
    expect(readClickUpRedirect('?clickup=connected&projectId=p1')).toEqual({ status: 'connected' });
    expect(readClickUpRedirect('?clickup=error&message=expirou')).toEqual({ status: 'error', message: 'expirou' });
    expect(readClickUpRedirect('?clickup=error')).toEqual({ status: 'error', message: null });
  });

  it('ignora o que não é do callback', () => {
    expect(readClickUpRedirect('')).toBeNull();
    expect(readClickUpRedirect('?clickup=outra')).toBeNull();
  });
});

describe('withoutClickUpRedirect', () => {
  it('remove só os parâmetros do callback', () => {
    expect(withoutClickUpRedirect('?clickup=authorized&workspaces=6&aba=projetos')).toBe('?aba=projetos');
    expect(withoutClickUpRedirect('?clickup=error&message=x')).toBe('');
  });
});
