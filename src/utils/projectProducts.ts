import type { ProductStatus } from '../data/products';

/*
 * Produtos de cada projeto (o líder cadastra no Dashboard de projetos; os públicos aparecem em `/produtos`).
 * Quem valida e decide acesso é a TYTO.club-API (`/api/projects/:id/products`, `/api/public/produtos`);
 * aqui só o que o formulário e a página precisam, puro e testado.
 */

export interface ProductPlan {
  name: string;
  price: string;
  description: string;
}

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
  /** Dados de venda lidos pelo agente de vendas; nunca aparecem na página pública. */
  audience: string;
  plans: ProductPlan[];
  plansUrl: string;
  commercialRules: string;
  supportContact: string;
  /** Consulta de estado de compra no sistema do produto (https). */
  purchaseStatusUrl: string;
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
  audience: string;
  /** Um plano por linha: "Nome | preço | descrição (opcional)". */
  plans: string;
  plansUrl: string;
  commercialRules: string;
  supportContact: string;
  purchaseStatusUrl: string;
}

export const EMPTY_PRODUCT_FORM: ProjectProductForm = {
  name: '',
  tagline: '',
  description: '',
  status: 'desenvolvimento',
  highlights: '',
  url: '',
  public: true,
  audience: '',
  plans: '',
  plansUrl: '',
  commercialRules: '',
  supportContact: '',
  purchaseStatusUrl: '',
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
    audience: product.audience ?? '',
    plans: (product.plans ?? []).map(planToLine).join('\n'),
    plansUrl: product.plansUrl ?? '',
    commercialRules: product.commercialRules ?? '',
    supportContact: product.supportContact ?? '',
    purchaseStatusUrl: product.purchaseStatusUrl ?? '',
  };
}

function planToLine(plan: ProductPlan): string {
  return [plan.name, plan.price, plan.description].filter((part, i) => i < 2 || part).join(' | ');
}

/** "Básico | R$ 49/mês | 1 usuário" por linha → planos (linha sem nome ou sem preço é ignorada; a API valida de novo). */
export function parsePlanLines(raw: string): ProductPlan[] {
  const plans: ProductPlan[] = [];
  for (const line of raw.split('\n')) {
    const [name = '', price = '', ...rest] = line.split('|').map((part) => part.replace(/\s+/g, ' ').trim());
    if (!name || !price) continue;
    plans.push({ name, price, description: rest.join(' | ') });
  }
  return plans;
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
    audience: form.audience.trim(),
    plans: parsePlanLines(form.plans),
    plansUrl: form.plansUrl.trim(),
    commercialRules: form.commercialRules.trim(),
    supportContact: form.supportContact.trim(),
    purchaseStatusUrl: form.purchaseStatusUrl.trim(),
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
