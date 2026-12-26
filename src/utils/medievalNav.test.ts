import { describe, expect, it } from 'vitest';
import { DEFAULT_MEDIEVAL_NAV, MEDIEVAL_NAV_OPTIONS, MEDIEVAL_NAV_STYLES, isActiveNavPath, parseMedievalNavStyle } from './medievalNav';

describe('parseMedievalNavStyle', () => {
  it('aceita os estilos conhecidos', () => {
    for (const style of MEDIEVAL_NAV_STYLES) expect(parseMedievalNavStyle(style)).toBe(style);
  });

  it('volta ao padrão (ferro) com valor ausente ou desconhecido', () => {
    expect(DEFAULT_MEDIEVAL_NAV).toBe('ferro');
    for (const value of [null, undefined, '', 'pedra', 'FERRO', 'madeira', 3, {}]) {
      expect(parseMedievalNavStyle(value)).toBe('ferro');
    }
  });

  it('tem uma opção na tela para cada estilo', () => {
    expect(MEDIEVAL_NAV_OPTIONS.map((o) => o.id)).toEqual([...MEDIEVAL_NAV_STYLES]);
  });
});

describe('isActiveNavPath', () => {
  it('"/" só acende na raiz', () => {
    expect(isActiveNavPath('/', '/')).toBe(true);
    expect(isActiveNavPath('/', '/missions')).toBe(false);
  });

  it('acende na página e nas subpáginas, sem confundir prefixo', () => {
    expect(isActiveNavPath('/missions', '/missions')).toBe(true);
    expect(isActiveNavPath('/missions', '/missions/')).toBe(true);
    expect(isActiveNavPath('/missions', '/missions/abc')).toBe(true);
    expect(isActiveNavPath('/missions', '/missionsx')).toBe(false);
    expect(isActiveNavPath('/members', '/missions')).toBe(false);
  });

  it('ignora hash e query do link', () => {
    expect(isActiveNavPath('/conselho#pendencias', '/conselho')).toBe(true);
    expect(isActiveNavPath('/dominatium?x=1', '/dominatium')).toBe(true);
  });

  it('link externo nunca acende', () => {
    expect(isActiveNavPath('https://github.com', '/')).toBe(false);
    expect(isActiveNavPath('//clickup.com', '/')).toBe(false);
  });
});
