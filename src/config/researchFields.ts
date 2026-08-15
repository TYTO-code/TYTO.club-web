export interface ResearchField {
  id: string;
  label: string;
  icon: string;
  description: string;
  colorClass: string;
  badgeClass: string;
}

/**
 * Áreas de pesquisa/atuação científica de um membro (Computação, Física,
 * Matemática e as diversas Engenharias) — só o Conselho (via `admin`, que
 * todo Conselheiro já possui, ver `conselhoService.ts`) pode atribuir isso a
 * outro membro. Ponto de partida para o espaço dedicado a pesquisadores e
 * cientistas da TYTO; hoje só alimenta a flag decorativa no card de membro e
 * o modal de detalhes.
 */
export const RESEARCH_FIELDS: ResearchField[] = [
  {
    id: 'computer_science',
    label: 'Ciência da Computação',
    icon: '💻',
    description: 'Algoritmos, teoria da computação, sistemas e fundamentos computacionais.',
    colorClass: 'text-cyan-400',
    badgeClass: 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300',
  },
  {
    id: 'software_engineering',
    label: 'Engenharia de Software',
    icon: '🛠️',
    description: 'Arquitetura de sistemas, engenharia de produto e qualidade de software.',
    colorClass: 'text-blue-400',
    badgeClass: 'bg-blue-500/10 border-blue-500/30 text-blue-300',
  },
  {
    id: 'cybersecurity',
    label: 'Engenharia de Cibersegurança',
    icon: '🛡️',
    description: 'Segurança ofensiva/defensiva, criptografia e resposta a incidentes.',
    colorClass: 'text-red-400',
    badgeClass: 'bg-red-500/10 border-red-500/30 text-red-300',
  },
  {
    id: 'data_science_ai',
    label: 'Ciência de Dados & IA',
    icon: '🤖',
    description: 'Aprendizado de máquina, inteligência artificial e análise de dados.',
    colorClass: 'text-fuchsia-400',
    badgeClass: 'bg-fuchsia-500/10 border-fuchsia-500/30 text-fuchsia-300',
  },
  {
    id: 'physics',
    label: 'Física',
    icon: '⚛️',
    description: 'Física teórica, experimental e aplicada.',
    colorClass: 'text-indigo-400',
    badgeClass: 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300',
  },
  {
    id: 'mathematics',
    label: 'Matemática',
    icon: '📐',
    description: 'Matemática pura, aplicada e estatística.',
    colorClass: 'text-violet-400',
    badgeClass: 'bg-violet-500/10 border-violet-500/30 text-violet-300',
  },
  {
    id: 'electrical_engineering',
    label: 'Engenharia Elétrica',
    icon: '⚡',
    description: 'Sistemas elétricos, eletrônica e automação.',
    colorClass: 'text-amber-400',
    badgeClass: 'bg-amber-500/10 border-amber-500/30 text-amber-300',
  },
  {
    id: 'mechanical_engineering',
    label: 'Engenharia Mecânica',
    icon: '⚙️',
    description: 'Sistemas mecânicos, mecatrônica e manufatura.',
    colorClass: 'text-orange-400',
    badgeClass: 'bg-orange-500/10 border-orange-500/30 text-orange-300',
  },
  {
    id: 'civil_engineering',
    label: 'Engenharia Civil',
    icon: '🏗️',
    description: 'Estruturas, construção e infraestrutura.',
    colorClass: 'text-stone-400',
    badgeClass: 'bg-stone-500/10 border-stone-500/30 text-stone-300',
  },
  {
    id: 'production_engineering',
    label: 'Engenharia de Produção',
    icon: '📊',
    description: 'Processos, logística e otimização de sistemas produtivos.',
    colorClass: 'text-emerald-400',
    badgeClass: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300',
  },
  {
    id: 'chemistry',
    label: 'Química',
    icon: '🧪',
    description: 'Química pura, aplicada e engenharia química.',
    colorClass: 'text-green-400',
    badgeClass: 'bg-green-500/10 border-green-500/30 text-green-300',
  },
  {
    id: 'biology',
    label: 'Biologia & Biotecnologia',
    icon: '🧬',
    description: 'Ciências biológicas, biotecnologia e bioinformática.',
    colorClass: 'text-teal-400',
    badgeClass: 'bg-teal-500/10 border-teal-500/30 text-teal-300',
  },
];

export function getResearchField(id?: string | null): ResearchField | undefined {
  if (!id) return undefined;
  return RESEARCH_FIELDS.find((field) => field.id === id);
}
