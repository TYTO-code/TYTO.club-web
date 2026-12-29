import { RESEARCH_LAB_TOOLS, TOOL_CATEGORIES } from '../data/researchLabTools';
import { DEV_TOOLS_META } from '../data/devToolsMeta';
import type { ToolCategoryId, ToolMeta } from '../types/researchLab';

/** Categorias do catálogo: as 10 científicas, mais "dev" (ex-Developer Tools) e "mylab". */
export type CatalogCategoryId = ToolCategoryId | 'dev' | 'mylab';

export const CATALOG_CATEGORY_ORDER: CatalogCategoryId[] = [
  ...TOOL_CATEGORIES.map((c) => c.id),
  'dev',
  'mylab',
];

export interface CatalogEntry {
  id: string;
  category: CatalogCategoryId;
  subcategory: string;
  name: string;
  description: string;
  keywords: string[];
  available: boolean;
}

export const MYLAB_ENTRY_ID = 'mylab';
export const DEV_PREFIX = 'dev-';

export interface DevTexts {
  [devId: string]: { name: string; description: string };
}

/** Junta ferramentas científicas, de desenvolvedor e "Meu Laboratório" num catálogo único. */
export function buildCatalog(devTexts: DevTexts, mylab: { name: string; description: string }): CatalogEntry[] {
  const science: CatalogEntry[] = RESEARCH_LAB_TOOLS.map((t: ToolMeta) => ({
    id: t.id,
    category: t.category,
    subcategory: t.subcategory,
    name: t.name,
    description: t.description,
    keywords: t.keywords,
    available: t.available,
  }));
  const dev: CatalogEntry[] = DEV_TOOLS_META.filter((m) => devTexts[m.id]).map((m) => ({
    id: DEV_PREFIX + m.id,
    category: 'dev',
    subcategory: '',
    name: devTexts[m.id].name,
    description: devTexts[m.id].description,
    keywords: m.keywords,
    available: true,
  }));
  const mine: CatalogEntry = {
    id: MYLAB_ENTRY_ID,
    category: 'mylab',
    subcategory: '',
    name: mylab.name,
    description: mylab.description,
    keywords: ['experimentos', 'projetos', 'referências', 'salvos', 'experiments'],
    available: true,
  };
  return [...science, ...dev, mine];
}

export function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export interface CatalogFilter {
  query: string;
  category: CatalogCategoryId | 'all' | 'favorites';
  favorites: string[];
}

/** Filtra por categoria/favoritos e busca (todas as palavras da busca precisam aparecer; sem acento nem caixa). */
export function filterCatalog(entries: CatalogEntry[], filter: CatalogFilter): CatalogEntry[] {
  const words = normalize(filter.query).split(/\s+/).filter(Boolean);
  return entries.filter((e) => {
    if (filter.category === 'favorites' && !filter.favorites.includes(e.id)) return false;
    if (filter.category !== 'all' && filter.category !== 'favorites' && e.category !== filter.category) return false;
    if (words.length === 0) return true;
    const hay = normalize([e.name, e.description, e.subcategory, ...e.keywords].join(' '));
    return words.every((w) => hay.includes(w));
  });
}

export function countByCategory(entries: CatalogEntry[]): Record<CatalogCategoryId, number> {
  const out = Object.fromEntries(CATALOG_CATEGORY_ORDER.map((c) => [c, 0])) as Record<CatalogCategoryId, number>;
  for (const e of entries) out[e.category] += 1;
  return out;
}

export function isCatalogCategory(value: string | null): value is CatalogCategoryId {
  return value !== null && (CATALOG_CATEGORY_ORDER as string[]).includes(value);
}

export function toolPath(id: string): string {
  return `/research-lab/${encodeURIComponent(id)}`;
}

export type LabSection =
  | 'math' | 'physics' | 'engineering' | 'data' | 'plot' | 'research' | 'latex' | 'ml' | 'simulation' | 'converter';

/** Em qual laboratório (e aba interna) mora cada ferramenta científica. */
export function resolveLab(id: string): { section: LabSection; subTab?: string } | null {
  if (id.startsWith('math-eq-')) return { section: 'math', subTab: 'equations' };
  if (['math-derivative', 'math-integral', 'math-limit', 'math-taylor'].includes(id)) return { section: 'math', subTab: 'calculus' };
  if (['math-matrix-ops', 'math-eigen'].includes(id)) return { section: 'math', subTab: 'matrices' };
  if (id === 'math-vectors') return { section: 'math', subTab: 'vectors' };
  if (id.startsWith('math-stats-')) return { section: 'math', subTab: 'statistics' };
  if (id === 'math-grapher') return { section: 'math', subTab: 'grapher' };
  if (id.startsWith('math-')) return { section: 'math', subTab: 'calculator' };

  if (['phys-kinematics', 'phys-projectile', 'phys-newton', 'phys-energy', 'phys-momentum', 'phys-circular', 'phys-gravitation'].includes(id)) return { section: 'physics', subTab: 'mechanics' };
  if (['phys-temp', 'phys-heat', 'phys-ideal-gas'].includes(id)) return { section: 'physics', subTab: 'thermodynamics' };
  if (['phys-ohm', 'phys-resistors', 'phys-rc'].includes(id)) return { section: 'physics', subTab: 'electricity' };
  if (id === 'phys-waves') return { section: 'physics', subTab: 'waves' };
  if (id === 'phys-optics') return { section: 'physics', subTab: 'optics' };
  if (id.startsWith('phys-')) return { section: 'physics', subTab: 'modern' };

  if (id.startsWith('eng-civil-')) return { section: 'engineering', subTab: 'civil' };
  if (id.startsWith('eng-elec-')) return { section: 'engineering', subTab: 'electrical' };
  if (id.startsWith('eng-mech-')) return { section: 'engineering', subTab: 'mechanical' };
  if (id.startsWith('eng-comp-')) return { section: 'engineering', subTab: 'computer' };

  if (id === 'ml-dataset-analyzer') return { section: 'data' };
  if (['ml-metrics', 'ml-regression-metrics'].includes(id)) return { section: 'ml', subTab: 'metrics' };
  if (['ml-kmeans', 'ml-pca'].includes(id)) return { section: 'ml', subTab: 'clustering' };
  if (id === 'ml-nn-viewer') return { section: 'ml', subTab: 'network' };

  if (id === 'sim-projectile') return { section: 'simulation', subTab: 'projectile' };
  if (id === 'sim-pendulum') return { section: 'simulation', subTab: 'pendulum' };
  if (id === 'sim-spring') return { section: 'simulation', subTab: 'spring' };
  if (id.startsWith('sim-')) return { section: 'simulation', subTab: 'more' };

  if (id.startsWith('conv-')) return { section: 'converter' };
  if (id.startsWith('data-')) return { section: 'data' };
  if (id.startsWith('plot-')) return { section: 'plot' };
  if (id.startsWith('research-')) return { section: 'research' };
  if (id.startsWith('latex-')) return { section: 'latex' };
  return null;
}
