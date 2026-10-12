// 1. Definições de Tipos
export type MissionCategory = 'Web' | 'Infra' | 'IA' | 'Arquitetura' | 'Segurança' | 'Comercial' | 'Midia' | 'Pesquisa';

export interface MissionSubcategoryDetail {
  id: string;
  label: string;
}

interface CategoryDetail {
  id: MissionCategory;
  label: string;
  description: string;
  subcategories: MissionSubcategoryDetail[];
}

// 2. Fonte única de dados para Categorias e Subcategorias
export const MISSION_CATEGORIES: Record<MissionCategory, CategoryDetail> = {
  Web: {
    id: 'Web', label: 'Web', description: 'Interfaces, APIs, regras de negócio e integrações de aplicações web.',
    subcategories: [
      { id: 'Frontend', label: 'Frontend' },
      { id: 'Backend', label: 'Backend' },
    ],
  },
  Infra: {
    id: 'Infra', label: 'Infraestrutura', description: 'Configuração de servidores, pipelines de CI/CD, automação e cloud.',
    subcategories: [],
  },
  IA: {
    id: 'IA', label: 'IA', description: 'Modelos preditivos, agentes autônomos e LLMs.',
    subcategories: [],
  },
  Arquitetura: {
    id: 'Arquitetura', label: 'Arquitetura', description: 'Modelagem de sistemas complexos e performance.',
    subcategories: [],
  },
  Segurança: {
    id: 'Segurança', label: 'Segurança', description: 'Auditoria de código, criptografia e proteção de dados.',
    subcategories: [],
  },
  Comercial: {
    id: 'Comercial', label: 'Comercial', description: 'Estratégias de monetização, validação e pitching.',
    subcategories: [],
  },
  Midia: {
    id: 'Midia', label: 'Mídias', description: 'Produção de conteúdo e comunicação.',
    subcategories: [],
  },
  Pesquisa: {
    id: 'Pesquisa', label: 'Pesquisa Acadêmica', description: 'Estudos, artigos e pesquisa acadêmica aplicada.',
    subcategories: [],
  },
};

// Missões antigas foram salvas com a subcategoria no próprio campo `category`
// (ex: "Backend", "Mídias"). Este mapa resolve essas missões para a nova
// categoria pai sem exigir reescrita dos documentos existentes.
const LEGACY_CATEGORY_TO_PARENT: Record<string, MissionCategory> = {
  Frontend: 'Web',
  Backend: 'Web',
  Infra: 'Infra',
  IA: 'IA',
  Arquitetura: 'Arquitetura',
  Segurança: 'Segurança',
  Comercial: 'Comercial',
  Mídias: 'Midia',
  'Pesquisa Academica': 'Pesquisa',
};

export function resolveMissionCategory(rawCategory?: string): MissionCategory | undefined {
  if (!rawCategory) return undefined;
  if (rawCategory in MISSION_CATEGORIES) return rawCategory as MissionCategory;
  return LEGACY_CATEGORY_TO_PARENT[rawCategory];
}

export function resolveMissionSubcategory(rawCategory?: string, subcategory?: string): string | undefined {
  if (subcategory) return subcategory;

  const parent = resolveMissionCategory(rawCategory);
  if (!parent || !rawCategory) return undefined;

  const isValidSubcategoryOfParent = MISSION_CATEGORIES[parent].subcategories.some(
    (option) => option.id === rawCategory
  );

  return isValidSubcategoryOfParent ? rawCategory : undefined;
}

export const MISSION_CATEGORIES_LIST = Object.values(MISSION_CATEGORIES);
