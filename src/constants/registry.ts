import { 
  Infinity, Gem, Crown, Scroll, Swords, Gavel, Medal, Tent, Shield, Star, Sword, Hammer, Wrench, Backpack, PenTool, LucideIcon 
} from 'lucide-react';

// 1. Definições de Tipos
export type MissionCategory = 'Web' | 'Infra' | 'IA' | 'Arquitetura' | 'Segurança' | 'Comercial' | 'Midia' | 'Pesquisa';

export type UserTier =
  | 'Omni' | 'Renovek' | 'Dominador'
  | 'Monarca' | 'Suserano' | 'Senhor da Guerra'
  | 'Lorde' | 'Dom' | 'Comandante'
  | 'Centurião' | 'Oficial' | 'Legionário Desafiante'
  | 'Mestre de Armas' | 'Veterano' | 'Armeiro'
  | 'Escudeiro' | 'Neófito';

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

export interface TierDetail {
  name: UserTier;
  xp: string; // Mantido como string formatada para bater com a sua UI original
  icon: LucideIcon;
  color: string;
  desc: string;
  longDesc: string;
  perks: string[];
}

interface HierarchyGroup {
  title: string;
  description: string;
  color: string;
  borderColor: string;
  bgGradient: string;
  ranks: UserTier[]; // Mapeamento por ID para a fonte única de dados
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

// 3. Fonte única de dados para TODOS os Tiers individuais
export const USER_TIERS: Record<UserTier, TierDetail> = {
  Omni: {
    name: 'Omni', xp: '214.748.364.800', icon: Infinity, color: 'text-cyan-300',
    desc: 'A autoridade máxima.',
    longDesc: 'O Omni é a autoridade máxima. Representa um membro que não apenas domina, mas moldou o próprio ecossistema TYTO.',
    perks: ['Voto de Minerva em decisões da comunidade', 'Acesso vitalício a todos os recursos', 'PC Gamer de até R$20.000']
  },
  Renovek: {
    name: 'Renovek', xp: '53.687.091.200', icon: Gem, color: 'text-violet-300',
    desc: 'Ápice da estabilidade financeira da TYTO. Ponto mais alto em remuneração.',
    longDesc: 'Membros que alcançaram um nível de contribuição e conhecimento que beira o impossível. São os guardiões do clube.',
    perks: ['500.000 Dracmas', 'Criação de sub-comunidades oficiais', 'Badge de perfil animada exclusiva', 'Convite para eventos presença VIP', 'Viagens pagas em até R$5.000 por semestre']
  },
  Dominador: {
    name: 'Dominador', xp: '13.421.772.800', icon: Crown, color: 'text-amber-400',
    desc: 'Controle completo sobre todo o sistema. Inclusive, sobre outros monarcas.',
    longDesc: 'Aquele que domina todas as stacks e lidera projetos de escala global dentro do ecossistema.',
    perks: ['Sociedade na Holding', 'Acesso a todos os recursos da Atena', 'Cargo de moderador global']
  },
  Monarca: {
    name: 'Monarca', xp: '3.355.443.200', icon: Crown, color: 'text-yellow-400',
    desc: 'Líder supremo de grandes divisões.',
    longDesc: 'Garante a ordem e o progresso das guildas. Um pilar de liderança e estratégia.',
    perks: ['Poder de banimento de membros/bots/spam', 'Canal de voz exclusivo', 'Personalização de todos os itens']
  },
  Suserano: {
    name: 'Suserano', xp: '838.860.800', icon: Scroll, color: 'text-orange-400',
    desc: 'Ditador das regras e autoridades da TYTO.',
    longDesc: 'Responsável por revisar as normas da comunidade e garantir que a ordem e o conhecimento seja transmitido corretamente.',
    perks: ['Notebook de até R$6.000', 'Decisão na criação e manutenção de normas e diretrizes', 'Possibilidade de multiplicador permanente de XP 1.5x (Comprado com Dracmas)']
  },
  'Senhor da Guerra': {
    name: 'Senhor da Guerra', xp: '209.715.200', icon: Swords, color: 'text-red-400',
    desc: 'Líder de grandes equipes e voz mais importante em tomada de decisões.',
    longDesc: 'Lidera os maiores desafios de programação, justas e torneios internos.',
    perks: ['Uso do Claude pago pela TYTO', 'Escolher liderar qualquer time em competições', 'Capa de perfil exclusiva']
  },
  Lorde: {
    name: 'Lorde', xp: '52.428.800', icon: Gavel, color: 'text-indigo-300',
    desc: 'Mais equipes, mais confiança, mais recursos. Você dita as regras.',
    longDesc: 'Reconhecido por sua consistência e apoio aos novos membros.',
    perks: ['Drone de até R$3000', 'Acesso a câmara dos lordes', 'Cupom mensal na loja TYTO']
  },
  Dom: {
    name: 'Dom', xp: '13.107.200', icon: Medal, color: 'text-blue-400',
    desc: 'O padrão de ouro do clube.',
    longDesc: 'Membros que provaram seu valor em múltiplos projetos complexos.',
    perks: ['R$500 em financiamento de projeto pessoal', 'Acesso ao laboratório TYTO']
  },
  Comandante: {
    name: 'Comandante', xp: '3.276.800', icon: Tent, color: 'text-teal-400',
    desc: 'Líder em atividades de maior valor.',
    longDesc: 'Gerencia pequenos grupos em sprints e desafios de código.',
    perks: ['Pode criar salas de estudo públicas e particulares', 'Poder para criar missões públicas']
  },
  'Centurião': {
    name: 'Centurião', xp: '819.200', icon: Swords, color: 'text-emerald-300',
    desc: 'Líder de equipe.',
    longDesc: 'Membro ativo que ajuda na organização e suporte.',
    perks: ['Suporte prioritário']
  },
  Oficial: {
    name: 'Oficial', xp: '204.800', icon: Shield, color: 'text-green-400',
    desc: 'Executor experiente.',
    longDesc: 'Domina as ferramentas básicas e auxilia nos Coding Justas.',
    perks: ['Prioridade de escolha para projetos']
  },
  'Legionário Desafiante': {
    name: 'Legionário Desafiante', xp: '51.200', icon: Star, color: 'text-lime-400',
    desc: 'Início da fase financeira na TYTO.',
    longDesc: 'Membro que superou os níveis básicos e começou a se destacar.',
    perks: ['Participação em sorteios']
  },
  'Mestre de Armas': {
    name: 'Mestre de Armas', xp: '12.800', icon: Sword, color: 'text-slate-200',
    desc: 'Domínio de habilidades.',
    longDesc: 'Membro que já completou diversos desafios técnicos.',
    perks: ['Acesso a repositórios privados']
  },
  Veterano: {
    name: 'Veterano', xp: '3.200', icon: Hammer, color: 'text-slate-300',
    desc: 'Membro com experiência.',
    longDesc: 'Superou a fase inicial e possui consistência no clube.',
    perks: ['Reações personalizadas', 'Acesso ao canal internacional de comunicação']
  },
  Armeiro: {
    name: 'Armeiro', xp: '800', icon: Wrench, color: 'text-slate-400',
    desc: 'Construtor de soluções.',
    longDesc: 'Membro que começou a contribuir com código e ideias.',
    perks: ['Badge de Armeiro']
  },
  Escudeiro: {
    name: 'Escudeiro', xp: '200', icon: Backpack, color: 'text-slate-300',
    desc: 'Auxiliar.',
    longDesc: 'Membro que já entendeu o funcionamento e começou a subir.',
    perks: ['Acesso ao canal geral']
  },
  Neófito: {
    name: 'Neófito', xp: '50', icon: PenTool, color: 'text-slate-400',
    desc: 'O primeiro passo.',
    longDesc: 'Todo mestre começou por aqui. Bem-vindo ao clube!',
    perks: ['Instruções']
  }
};

// 4. Agrupamento estruturado da Hierarquia (Usado na página de Hierarquias)
export const HIERARCHY_TIERS: HierarchyGroup[] = [
  {
    title: 'Nível Divino', description: 'Zona exclusiva.', color: 'text-fuchsia-400', borderColor: 'border-fuchsia-500/50', bgGradient: 'from-fuchsia-950/20 to-purple-900/10',
    ranks: ['Omni', 'Renovek', 'Dominador']
  },
  {
    title: 'Alto Comando', description: 'Cargos com remuneração.', color: 'text-amber-500', borderColor: 'border-amber-500/40', bgGradient: 'from-amber-950/20 to-orange-900/10',
    ranks: ['Monarca', 'Suserano', 'Senhor da Guerra']
  },
  {
    title: 'Nobres', description: 'Preferidos em indicações. Podem ser eleitos Tribuno.', color: 'text-indigo-400', borderColor: 'border-indigo-500/30', bgGradient: 'from-indigo-950/20 to-blue-900/10',
    ranks: ['Lorde', 'Dom', 'Comandante']
  },
  {
    title: 'Oficiais de Campo', description: 'Líderes operacionais em projetos.', color: 'text-emerald-400', borderColor: 'border-emerald-500/30', bgGradient: 'from-emerald-950/20 to-green-900/10',
    ranks: ['Centurião', 'Oficial', 'Legionário Desafiante']
  },
  {
    title: 'Níveis de Combate', description: 'Membros mais ativos. Considerados para funções mais importantes.', color: 'text-slate-200', borderColor: 'border-slate-500/30', bgGradient: 'from-slate-900/20 to-gray-800/10',
    ranks: ['Mestre de Armas', 'Veterano', 'Armeiro']
  },
  {
    title: 'Níveis de Formação', description: 'O início.', color: 'text-slate-300', borderColor: 'border-slate-700', bgGradient: 'from-slate-900/50 to-slate-800/30',
    ranks: ['Escudeiro', 'Neófito']
  }
];

export const MISSION_CATEGORIES_LIST = Object.values(MISSION_CATEGORIES);
export const USER_TIERS_LIST = Object.values(USER_TIERS);
