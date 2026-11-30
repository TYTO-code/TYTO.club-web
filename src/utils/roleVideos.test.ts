import { describe, expect, it } from 'vitest';
import { audiencesPresent, filterByAudience, parseRoleVideoList, safeEmbedUrl, safeExternalUrl } from './roleVideos';

describe('parseRoleVideoList', () => {
  it('lê a resposta da API e ignora lixo', () => {
    const list = parseRoleVideoList({
      videos: [
        { id: 'a', title: 'A', url: 'https://youtu.be/x', embedUrl: 'https://www.youtube-nocookie.com/embed/abcdefghijk', audience: 'rex', canManage: true },
        { id: 'b', title: 'B', embedUrl: 'javascript:alert(1)', audience: 'chefe' },
        { title: 'sem id' },
        null,
      ],
      publishableAudiences: ['rex', 'admin', 'todos'],
    });
    expect(list.videos).toHaveLength(2);
    expect(list.videos[0]).toMatchObject({ id: 'a', audience: 'rex', canManage: true });
    expect(list.videos[1]).toMatchObject({ id: 'b', audience: null, embedUrl: null, canManage: false });
    expect(list.publishableAudiences).toEqual(['todos', 'rex']);
  });

  it('resposta vazia ou estranha vira lista vazia', () => {
    expect(parseRoleVideoList(null)).toEqual({ videos: [], publishableAudiences: [] });
    expect(parseRoleVideoList({ videos: 'x' })).toEqual({ videos: [], publishableAudiences: [] });
  });
});

describe('safeEmbedUrl / safeExternalUrl', () => {
  it('só players conhecidos e https', () => {
    expect(safeEmbedUrl('https://player.vimeo.com/video/1?h=ab')).toBe('https://player.vimeo.com/video/1?h=ab');
    expect(safeEmbedUrl('https://evil.example.com/embed')).toBeNull();
    expect(safeEmbedUrl('https://www.youtube-nocookie.com/embed/x" onload="')).toBeNull();
    expect(safeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(safeExternalUrl('https://youtu.be/x')).toBe('https://youtu.be/x');
  });
});

describe('filtro por público', () => {
  const v = (id: string, audience: 'todos' | 'rex' | null) => ({ id, title: id, description: '', url: '', embedUrl: null, audience, createdByName: '', createdAt: null, canManage: false });
  const videos = [v('1', 'todos'), v('2', 'rex'), v('3', null)];
  it('filtra e lista só os públicos presentes', () => {
    expect(filterByAudience(videos, 'rex').map((x) => x.id)).toEqual(['2']);
    expect(filterByAudience(videos, null)).toHaveLength(3);
    expect(audiencesPresent(videos)).toEqual(['todos', 'rex']);
  });
});
