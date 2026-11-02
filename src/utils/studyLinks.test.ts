import { describe, expect, it } from 'vitest';
import {
  addTags,
  detectPlatform,
  extractNoteMetadata,
  filterStudyLinks,
  isSafeStudyHref,
  normalizeTag,
  STUDY_LINK_TAGS_MAX,
  suggestTags,
  tagCounts,
  type StudyLink,
} from './studyLinks';

const link = (over: Partial<StudyLink>): StudyLink => ({
  id: 'x',
  ownerUid: 'u',
  title: 'Nota',
  url: 'https://example.com',
  platform: 'other',
  tags: [],
  visibility: 'private',
  createdAt: null,
  updatedAt: null,
  ...over,
});

describe('detectPlatform', () => {
  it('reconhece as plataformas e ignora o que ainda não é URL', () => {
    expect(detectPlatform('https://github.com/f/cofre')).toBe('github');
    expect(detectPlatform('https://fulano.notion.site/abc')).toBe('notion');
    expect(detectPlatform('https://publish.obsidian.md/f/a')).toBe('obsidian');
    expect(detectPlatform('obsidian://open?vault=V&file=a')).toBe('obsidian');
    expect(detectPlatform('https://docs.google.com/document/d/1')).toBe('google-docs');
    expect(detectPlatform('https://github.com.example.com')).toBe('other');
    expect(detectPlatform('github.com/f')).toBeNull();
    expect(detectPlatform('javascript:alert(1)')).toBeNull();
  });

  it('só libera href seguro', () => {
    expect(isSafeStudyHref('https://a.com')).toBe(true);
    expect(isSafeStudyHref('obsidian://open?vault=V')).toBe(true);
    expect(isSafeStudyHref('javascript:alert(1)')).toBe(false);
    expect(isSafeStudyHref('data:text/html,x')).toBe(false);
  });
});

describe('tags', () => {
  it('normaliza como o Obsidian e a API', () => {
    expect(normalizeTag('#Estrutura de Dados')).toBe('estrutura-de-dados');
    expect(normalizeTag('Java/Spring')).toBe('java/spring');
    expect(normalizeTag('#')).toBeNull();
  });

  it('addTags não repete nem passa do limite', () => {
    expect(addTags(['java'], ['#Java', 'sql'])).toEqual(['java', 'sql']);
    const many = Array.from({ length: 20 }, (_, i) => `t${i}`);
    expect(addTags([], many)).toHaveLength(STUDY_LINK_TAGS_MAX);
  });
});

describe('extractNoteMetadata', () => {
  it('lê frontmatter em lista e #tags do corpo', () => {
    const md = [
      '---',
      'title: "Spring Boot"',
      'tags:',
      '  - java',
      '  - backend/api',
      '---',
      '# Outro título',
      'Texto com #revisão e #2024 e page#ancora.',
      '```',
      '#include <stdio.h>',
      '```',
    ].join('\n');
    expect(extractNoteMetadata(md)).toEqual({ title: 'Spring Boot', tags: ['java', 'backend/api', 'revisão'] });
  });

  it('aceita tags inline, separadas por vírgula ou espaço', () => {
    expect(extractNoteMetadata('---\ntags: [java, "sql"]\n---\n').tags).toEqual(['java', 'sql']);
    expect(extractNoteMetadata('---\ntags: java, sql\n---\n').tags).toEqual(['java', 'sql']);
    expect(extractNoteMetadata('---\ntags: java sql\n---\n').tags).toEqual(['java', 'sql']);
  });

  it('sem frontmatter usa o primeiro cabeçalho', () => {
    expect(extractNoteMetadata('# Grafos\n\n#algoritmos')).toEqual({ title: 'Grafos', tags: ['algoritmos'] });
    expect(extractNoteMetadata('')).toEqual({ title: null, tags: [] });
  });
});

describe('filtro, contagem e sugestão', () => {
  const links = [
    link({ id: '1', title: 'Spring', tags: ['java', 'backend'] }),
    link({ id: '2', title: 'Grafos', url: 'https://github.com/f/grafos', tags: ['algoritmos', 'java'] }),
    link({ id: '3', title: 'CSS Grid', tags: ['frontend'] }),
  ];

  it('filtra por todas as tags escolhidas e busca em título, URL e tag', () => {
    expect(filterStudyLinks(links, '', ['java']).map((l) => l.id)).toEqual(['1', '2']);
    expect(filterStudyLinks(links, '', ['java', 'backend']).map((l) => l.id)).toEqual(['1']);
    expect(filterStudyLinks(links, 'github', []).map((l) => l.id)).toEqual(['2']);
    expect(filterStudyLinks(links, '#front', []).map((l) => l.id)).toEqual(['3']);
  });

  it('conta tags, mais usadas primeiro', () => {
    expect(tagCounts(links)[0]).toEqual({ tag: 'java', count: 2 });
  });

  it('sugere tags conhecidas, prefixo antes de trecho, sem as já escolhidas', () => {
    const known = ['java', 'javascript', 'backend/java', 'sql'];
    expect(suggestTags('jav', known, [])).toEqual(['java', 'javascript', 'backend/java']);
    expect(suggestTags('jav', known, ['java'])).toEqual(['javascript', 'backend/java']);
    expect(suggestTags('ql', known, [])).toEqual(['sql']);
    expect(suggestTags('', known, ['sql'], 2)).toEqual(['java', 'javascript']);
  });
});
