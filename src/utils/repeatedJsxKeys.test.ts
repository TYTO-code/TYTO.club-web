import { describe, expect, it } from 'vitest';
import conselheiro from '../pages/ConselheiroPanel.tsx?raw';
import tribuno from '../pages/TribunoPanel.tsx?raw';
import dominatium from '../pages/DominatiumCentral.tsx?raw';
import { panelSectionContents, repeatedJsxKeys } from './repeatedJsxKeys';

describe('repeatedJsxKeys', () => {
  it('acha a mesma chave simples em mais de um irmão', () => {
    const src = '<A key={code} /> <B key={code} /> <C key="x" /> <D key="x" /> <E key={other} />';
    expect(repeatedJsxKeys(src)).toEqual(['"x"', 'code']);
  });

  it('ignora chave de .map (acesso a campo) e chave única', () => {
    const src = 'list.map((item) => <A key={item.id} />); list2.map((m) => <B key={m.id} />); <Fragment key={code}>';
    expect(repeatedJsxKeys(src)).toEqual([]);
  });
});

// Regressão: "muitas seções duplicadas no painel do Conselheiro" (2026-11-22).
describe('painéis em seções não repetem chave entre irmãos', () => {
  const pages: Record<string, string> = {
    'ConselheiroPanel.tsx': conselheiro,
    'TribunoPanel.tsx': tribuno,
    'DominatiumCentral.tsx': dominatium,
  };
  for (const [page, source] of Object.entries(pages)) {
    const sections = panelSectionContents(source);

    it(`${page} tem seções`, () => {
      expect(Object.keys(sections).length).toBeGreaterThan(1);
    });

    for (const [id, content] of Object.entries(sections)) {
      it(`${page} #${id}`, () => {
        expect(repeatedJsxKeys(content)).toEqual([]);
      });
    }
  }
});
