import { describe, expect, it } from 'vitest';
import { buildProjectBanners, projectDashboardHref, projectMonogram, safeLogoUrl, visibleBanners } from './projectBanners';

describe('safeLogoUrl', () => {
  it('aceita só https', () => {
    expect(safeLogoUrl('https://exemplo.com/logo.png')).toBe('https://exemplo.com/logo.png');
    expect(safeLogoUrl('  https://exemplo.com/a.svg ')).toBe('https://exemplo.com/a.svg');
    for (const bad of ['http://exemplo.com/a.png', 'javascript:alert(1)', 'data:image/png;base64,AAA', '/logo.png', '', null, 3]) {
      expect(safeLogoUrl(bad)).toBeNull();
    }
  });

  it('recusa link longo demais', () => {
    expect(safeLogoUrl(`https://exemplo.com/${'a'.repeat(1200)}`)).toBeNull();
  });
});

describe('projectMonogram', () => {
  it('pega até duas iniciais, sem acento', () => {
    expect(projectMonogram('Atena Gerente')).toBe('AG');
    expect(projectMonogram('mercúrio')).toBe('M');
    expect(projectMonogram('Élan de vendas')).toBe('ED');
    expect(projectMonogram('  ')).toBe('?');
  });
});

describe('buildProjectBanners', () => {
  const docs = [
    { id: 'p1', data: { title: 'Zeta', members: { u: 'contributor' } } },
    { id: 'p2', data: { title: 'Beta', members: { u: 'leader' }, logoUrl: 'https://x.com/b.png' } },
    { id: 'p3', data: { title: 'Alfa', members: { u: 'partner' }, logoUrl: 'http://x.com/a.png' } },
    { id: 'p4', data: { title: 'Fora', members: { outro: 'leader' } } },
    { id: 'p5', data: { title: 'Velho', members: { u: 'leader' }, status: 'Encerrado' } },
    { id: 'p6', data: { title: 'Estranho', members: { u: 'admin' } } },
    { id: 'p7', data: { members: { u: 'contributor' } } },
  ];

  it('só projetos do membro, com papel válido e não encerrados, líder primeiro', () => {
    const banners = buildProjectBanners(docs, 'u');
    expect(banners.map((b) => b.id)).toEqual(['p2', 'p3', 'p7', 'p1']);
    expect(banners[0]).toMatchObject({ role: 'leader', logoUrl: 'https://x.com/b.png', monogram: 'B' });
    expect(banners[1].logoUrl).toBeNull();
    expect(banners[2].title).toBe('p7');
  });
});

describe('visibleBanners', () => {
  it('corta e conta o resto', () => {
    const list = buildProjectBanners(
      Array.from({ length: 8 }, (_, i) => ({ id: `p${i}`, data: { title: `P${i}`, members: { u: 'contributor' } } })),
      'u'
    );
    expect(visibleBanners(list, 6)).toMatchObject({ hidden: 2 });
    expect(visibleBanners(list, 6).shown).toHaveLength(6);
    expect(visibleBanners(list.slice(0, 2), 6).hidden).toBe(0);
  });
});

describe('projectDashboardHref', () => {
  it('leva ao painel do projeto', () => {
    expect(projectDashboardHref('a b')).toBe('/project-dashboard?projectId=a%20b');
  });
});
