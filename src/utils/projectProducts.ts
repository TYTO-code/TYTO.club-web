import type { ProductStatus } from '../data/products';

/*
 * Produtos de cada projeto (o líder cadastra no Dashboard de projetos; os públicos aparecem em `/produtos`).
 * Quem valida e decide acesso é a TYTO.club-API (`/api/projects/:id/products`, `/api/public/produtos`);
 * aqui só o que o formulário e a página precisam, puro e testado.
 */

export interface ProjectProduct {
  id: string;
  projectId: string;
  name: string;
  tagline: string;
  description: string;
  status: ProductStatus;
  highlights: string[];
  url: string;
  public: boolean;
  /** Quem cadastrou e quem editou por último (nome registrado pela API no momento). */
  createdByName: string;
  updatedByName: string;
}

/** "Cadastrado por Ana" ou "Cadastrado por Ana · editado por Bruno". */
export function authorshipLine(product: Pick<ProjectProduct, 'createdByName' | 'updatedByName'>): string {
  const created = product.createdByName?.trim();
  const updated = product.updatedByName?.trim();
  if (!created) return updated ? `Editado por ${updated}` : '';
  return updated && updated !== created ? `Cadastrado por ${created} · editado por ${updated}` : `Cadastrado por ${created}`;
}

export interface PublicProjectProduct {
  id: string;
  projectId: string;
  projectTitle: string;
  name: string;
  tagline: string;
  description: string;
  status: ProductStatus;
  highlights: string[];
  url: string;
}

export interface ProjectProductForm {
  name: string;
  tagline: string;
  description: string;
  status: ProductStatus;
  /** Separados por vírgula no formulário. */
  highlights: string;
  url: string;
  public: boolean;
}

export const EMPTY_PRODUCT_FORM: ProjectProductForm = {
  name: '',
  tagline: '',
  description: '',
  status: 'desenvolvimento',
  highlights: '',
  url: '',
  public: true,
};

export function formFromProduct(product: ProjectProduct): ProjectProductForm {
  return {
    name: product.name,
    tagline: product.tagline,
    description: product.description,
    status: product.status,
    highlights: product.highlights.join(', '),
    url: product.url,
    public: product.public,
  };
}

/** Destaques: "IA, Relatórios , ia" → ["IA", "Relatórios"] (a API repete a limpeza e os limites). */
export function splitHighlights(raw: string): string[] {
  const out: string[] = [];
  for (const piece of raw.split(',')) {
    const value = piece.replace(/\s+/g, ' ').trim();
    if (value && !out.some((h) => h.toLowerCase() === value.toLowerCase())) out.push(value);
  }
  return out;
}

export function payloadFromForm(form: ProjectProductForm) {
  return {
    name: form.name.trim(),
    tagline: form.tagline.trim(),
    description: form.description.trim(),
    status: form.status,
    highlights: splitHighlights(form.highlights),
    url: form.url.trim(),
    public: form.public,
  };
}

const STATUSES: readonly ProductStatus[] = ['disponivel', 'beta', 'desenvolvimento'];
const str = (value: unknown) => (typeof value === 'string' ? value : '');

/** Lê a resposta de `GET /api/public/produtos` sem confiar no formato: item inválido some. */
export function parsePublicProjectProducts(body: unknown): PublicProjectProduct[] {
  const list = (body as { data?: { products?: unknown } } | null)?.data?.products;
  if (!Array.isArray(list)) return [];
  return list.flatMap((item): PublicProjectProduct[] => {
    if (typeof item !== 'object' || item === null) return [];
    const row = item as Record<string, unknown>;
    const name = str(row.name).trim();
    const status = STATUSES.includes(row.status as ProductStatus) ? (row.status as ProductStatus) : null;
    if (!str(row.id) || !str(row.projectId) || !name || !status) return [];
    return [
      {
        id: str(row.id),
        projectId: str(row.projectId),
        projectTitle: str(row.projectTitle) || 'Projeto',
        name,
        tagline: str(row.tagline),
        description: str(row.description),
        status,
        highlights: Array.isArray(row.highlights) ? row.highlights.filter((h): h is string => typeof h === 'string') : [],
        url: /^https:\/\//i.test(str(row.url)) ? str(row.url) : '',
      },
    ];
  });
}

/** Agrupa por projeto, mantendo a ordem em que a API devolveu. */
export function groupByProject(products: PublicProjectProduct[]): { projectId: string; projectTitle: string; products: PublicProjectProduct[] }[] {
  const groups: { projectId: string; projectTitle: string; products: PublicProjectProduct[] }[] = [];
  for (const product of products) {
    let group = groups.find((g) => g.projectId === product.projectId);
    if (!group) {
      group = { projectId: product.projectId, projectTitle: product.projectTitle, products: [] };
      groups.push(group);
    }
    group.products.push(product);
  }
  return groups;
}
