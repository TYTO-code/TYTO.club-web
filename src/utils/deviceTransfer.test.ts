import { describe, expect, it } from 'vitest';
import { formatSize, isOfferer, normalizeKey, parseWire, safeFileName } from './deviceTransfer';

describe('transferência entre aparelhos', () => {
  it('normaliza a chave como a API', () => {
    expect(normalizeKey('  Abc-123 XyZ ')).toBe('abc123xyz');
    expect(normalizeKey('curta')).toBeNull();
    expect(normalizeKey('abc!12345')).toBeNull();
  });

  it('só um dos aparelhos cria a oferta', () => {
    expect(isOfferer('aaa', 'bbb')).toBe(true);
    expect(isOfferer('bbb', 'aaa')).toBe(false);
  });

  it('formata tamanho', () => {
    expect(formatSize(512)).toBe('512 B');
    expect(formatSize(2048)).toBe('2.0 KB');
    expect(formatSize(5 * 1024 * 1024)).toBe('5.0 MB');
  });

  it('limpa o nome do arquivo', () => {
    expect(safeFileName('../../etc/passwd')).toBe('passwd');
    expect(safeFileName('a<b>.txt')).toBe('a_b_.txt');
    expect(safeFileName('a\u0000b\u001fc')).toBe('a_b_c');
    expect(safeFileName('')).toBe('arquivo');
  });

  it('lê só mensagens válidas', () => {
    expect(parseWire('{"t":"msg","text":"oi"}')).toEqual({ t: 'msg', text: 'oi' });
    expect(parseWire('{"t":"file-start","id":"1","name":"../x.png","size":3,"mime":"image/png"}')).toMatchObject({ name: 'x.png' });
    expect(parseWire('{"t":"file-start","id":"1","name":"x","size":-1}')).toBeNull();
    expect(parseWire('lixo')).toBeNull();
  });
});
