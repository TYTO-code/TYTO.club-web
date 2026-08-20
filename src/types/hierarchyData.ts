import { 
  Infinity, Gem, Crown, Scroll, Swords, Gavel, 
  Medal, Tent, Shield, Star, Sword, Hammer, 
  Wrench, Backpack, PenTool, LucideIcon 
} from 'lucide-react';

// Interface para um cargo individual (Rank)
export interface Rank {
  icon: LucideIcon;
  name: string;
  xp: string;
  color: string;
  desc: string;
  longDesc: string;
  perks: string[];
}

// Interface para o agrupamento de categorias (Tier)
export interface HierarchyTier {
  title: string;
  description: string;
  color: string;
  borderColor: string;
  bgGradient: string;
  ranks: Rank[];
}

// Massa de dados completa e centralizada
export const hierarchyTiers: HierarchyTier[] = [
  {
    title: 'Nível Divino',
    description: 'Zona exclusiva.',
    color: 'text-fuchsia-400',
    borderColor: 'border-fuchsia-500/50',
    bgGradient: 'from-fuchsia-950/20 to-purple-900/10',
    ranks: [
      {
        icon: Infinity,
        name: 'Omni',
        xp: '214.748.364.800',
        color: 'text-cyan-300',
        desc: 'A autoridade máxima.',
        longDesc: 'O Omni é a autoridade máxima. Representa um membro que não apenas domina, mas moldou o próprio ecossistema TYTO.',
        perks: ['Voto de Minerva em decisões da comunidade', 'Acesso vitalício a todos os recursos', 'PC Gamer de até R$20.000']
      },
      {
        icon: Gem,
        name: 'Renovek',
        xp: '53.687.091.200',
        color: 'text-violet-300',
        desc: 'Ápice da estabilidade financeira da TYTO. Ponto mais alto em remuneração.',
        longDesc: 'Membros que alcançaram um nível de contribuição e conhecimento que beira o impossível. São os guardiões do clube.',
        perks: ['500.000 Dracmas', 'Criação de sub-comunidades oficiais', 'Badge de perfil animada exclusiva', 'Convite para eventos presenciais VIP', 'Viagens pagas em até R$5.000 por semestre']
      },
      {
        icon: Crown,
        name: 'Dominador',
        xp: '13.421.772.800',
        color: 'text-amber-400',
        desc: 'Controle completo sobre todo o sistema. Inclusive, sobre outros monarcas.',
        longDesc: 'Aquele que domina todas as stacks e lidera projetos de escala global dentro do ecossistema.',
        perks: ['Sociedade na Holding', 'Acesso a todos os recursos da Atena', 'Cargo de moderador global']
      },
    ],
  },
  {
    title: 'Alto Comando',
    description: 'Os governantes e estrategistas da TYTO.',
    color: 'text-amber-500',
    borderColor: 'border-amber-500/40',
    bgGradient: 'from-amber-950/20 to-orange-900/10',
    ranks: [
      {
        icon: Crown,
        name: 'Monarca',
        xp: '3.355.443.200',
        color: 'text-yellow-400',
        desc: 'Líder supremo de grandes divisões.',
        longDesc: 'Garante a ordem e o progresso das guildas. Um pilar de liderança e estratégia.',
        perks: ['Poder de banimento de membros/bots/spam', 'Canal de voz exclusivo', 'Personalização de todos os itens']
      },
      {
        icon: Scroll,
        name: 'Suserano',
        xp: '838.860.800',
        color: 'text-orange-400',
        desc: 'Ditador das regras e autoridades da TYTO.',
        longDesc: 'Responsável por revisar as normas da comunidade e garantir que a ordem e o conhecimento seja transmitido corretamente.',
        perks: ['Decisão na criação e manutenção de normas e diretrizes', 'Possibilidade de multiplicador permanente de XP 1.5x (Comprado com Dracmas)']
      },
      {
        icon: Swords,
        name: 'Senhor da Guerra',
        xp: '209.715.200',
        color: 'text-red-400',
        desc: 'Líder de grandes equipes e voz mais importante em tomada de decisões.',
        longDesc: 'Lidera os maiores desafios de programação, justas e torneios internos.',
        perks: ['Notebook de até R$6.000', 'Escolher liderar qualquer time em competições', 'Capa de perfil exclusiva']
      },
    ],
  },
  {
    title: 'Nobreza',
    description: 'Elite TYTO.',
    color: 'text-indigo-400',
    borderColor: 'border-indigo-500/30',
    bgGradient: 'from-indigo-950/20 to-blue-900/10',
    ranks: [
      { icon: Gavel, name: 'Barão', xp: '52.428.800', color: 'text-indigo-300', desc: 'Mais equipes, mais confiança, mais recursos. Você dita as regras.', longDesc: 'Reconhecido por sua consistência e apoio aos novos membros.', perks: ['Drone de até R$3000', 'Acesso ao fórum de Nobres', 'Cupom mensal na loja TYTO'] },
      { icon: Medal, name: 'Dom', xp: '13.107.200', color: 'text-blue-400', desc: 'O padrão de ouro do clube.', longDesc: 'Membros que provaram seu valor em múltiplos projetos complexos.', perks: ['Beta tester de ferramentas', 'R$1000 em financiamento de projeto pessoal'] },
      { icon: Tent, name: 'Comandante', xp: '3.276.800', color: 'text-teal-400', desc: 'Líder de esquadrão tático.', longDesc: 'Gerencia pequenos grupos em sprints e desafios de código.', perks: ['Pode criar salas de estudo públicas e particulares', 'Acesso ao laboratório TYTO'] },
    ],
  },
  {
    title: 'Oficiais de Campo',
    description: 'Líderes operacionais do dia a dia.',
    color: 'text-emerald-400',
    borderColor: 'border-emerald-500/30',
    bgGradient: 'from-emerald-950/20 to-green-900/10',
    ranks: [
      { icon: Swords, name: 'Centurião', xp: '819.200', color: 'text-emerald-300', desc: 'Líder de equipe.', longDesc: 'Membro ativo que ajuda na organização e suporte.', perks: ['Suporte prioritário'] },
      { icon: Shield, name: 'Oficial', xp: '204.800', color: 'text-green-400', desc: 'Executor experiente.', longDesc: 'Domina as ferramentas básicas e auxilia nos Coding Justas.', perks: ['Prioridade de escolha para projetos'] },
      { icon: Star, name: 'Desafiante Legionário', xp: '51.200', color: 'text-lime-400', desc: 'Início da fase financeira na TYTO.', longDesc: 'Membro que superou os níveis básicos e começou a se destacar.', perks: ['Participação em sorteios'] },
    ],
  },
  {
    title: 'Níveis de Combate',
    description: 'Membros ativos e prontos.',
    color: 'text-slate-200',
    borderColor: 'border-slate-500/30',
    bgGradient: 'from-slate-900/20 to-gray-800/10',
    ranks: [
      { icon: Sword, name: 'Mestre de Armas', xp: '12.800', color: 'text-slate-200', desc: 'Domínio de habilidades.', longDesc: 'Membro que já completou diversos desafios técnicos.', perks: ['Acesso a repositórios privados'] },
      { icon: Hammer, name: 'Veterano', xp: '3.200', color: 'text-slate-300', desc: 'Membro com experiência.', longDesc: 'Superou a fase inicial e possui consistência no clube.', perks: ['Reações personalizadas'] },
      { icon: Wrench, name: 'Armeiro', xp: '800', color: 'text-slate-400', desc: 'Construtor de soluções.', longDesc: 'Membro que começou a contribuir com código e ideias.', perks: ['Badge de Armeiro'] },
    ],
  },
  {
    title: 'Níveis de Formação',
    description: 'O início da jornada no servidor.',
    color: 'text-slate-300',
    borderColor: 'border-slate-700',
    bgGradient: 'from-slate-900/50 to-slate-800/30',
    ranks: [
      { icon: Backpack, name: 'Escudeiro', xp: '200', color: 'text-slate-300', desc: 'Auxiliar.', longDesc: 'Membro que já entendeu o funcionamento e começou a subir.', perks: ['Acesso ao canal geral'] },
      { icon: PenTool, name: 'Neófito', xp: '50', color: 'text-slate-400', desc: 'O primeiro passo.', longDesc: 'Todo mestre começou por aqui. Bem-vindo ao clube!', perks: ['Boas-vindas oficial'] },
    ],
  },
];