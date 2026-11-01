export type SpecialRoleAccent = 'amber' | 'red' | 'emerald' | 'violet';

export interface SpecialRole {
  id: string;
  translation: string;
  title: string;
  subtitle: string;
  badge: string;
  description: string;
  role: string;
  whoAreThey: string;
  motto: string;
  howToJoin: string;
  /** Chave de acento (`hud-corners-{accent}`/`hud-panel-{accent}`, `src/styles/base.scss`) — a
   * Guarda Pretoriana não usa este campo, é a única com o chassi `.armored-panel` (Mech). */
  accent?: SpecialRoleAccent;
  focus: string;
  profile: string;
  coreActivity: string;
}

/**
 * Só os cargos que existem de verdade no sistema (Carta Institucional) — nada de papel puramente
 * narrativo. Cada um mapeia pra um mecanismo real: `userData.duxVecturium`/`conselheiro`/`dominatium`,
 * `polis.tribunoUid`, ou `guarda_pretoriana_members` (ver `docs/CARTA_INSTITUCIONAL.md`).
 */
export const specialRolesData: SpecialRole[] = [
  {
    id: 'dux',
    translation: 'O Guia',
    title: 'Dux Vecturium',
    subtitle: 'Mentoria registrada, sem território',
    badge: '🔱',
    description:
      'Cargo funcional, não territorial - atua sobre qualquer reino, sem mandato de prazo fixo. Cada mentoria prestada é registrada (Docendo discimus), sustentando a contenção de abuso e o pagamento em Dracmas/Axios por quem foi ajudado.',
    role: 'Mentoria direta de membros, com registro individual de cada mentoria prestada (Art. VI).',
    whoAreThey: 'Membros de patente mínima fixada pelo Dominatium, nomeados pelo Rex do próprio reino.',
    motto: 'Docendo discimus (Ensinando, aprendemos)',
    howToJoin: 'Nomeação direta do Rex de um reino, pelo seu painel na Central do Rex - critério de patente mínima global, a qualquer momento.',
    accent: 'amber',
    focus: 'Mentoria e Ensino',
    profile: 'Didático, paciente, sem mandato fixo',
    coreActivity: 'Mentorar e registrar cada mentoria',
  },
  {
    id: 'tribuno',
    translation: 'O Governante Local',
    title: 'Tribuno',
    subtitle: 'Autogoverno da Polis',
    badge: '⚖️',
    description:
      'Não é eleito por voto popular da Polis - é eleito pelos Conselheiros do reino, por maioria, o que mantém a Polis na mesma cadeia de prestação de contas do resto do reino em vez de um mandato paralelo.',
    role: 'Nomeação de responsáveis operacionais, mediação local, orçamento da Polis e prestação de contas semestral (Art. V).',
    whoAreThey: 'Membros de patente Centurião ou superior, candidatos por autocandidatura ou indicação de um Conselheiro.',
    motto: 'Urbs parva, cura magna (Cidade pequena, cuidado grande)',
    howToJoin: 'Cédula secreta entre os Conselheiros do reino - 1º turno por maioria simples, 2º turno entre os mais votados.',
    accent: 'emerald',
    focus: 'Governo local da Polis',
    profile: 'Presente, mediador, prestação de contas',
    coreActivity: 'Administrar a Polis e mediar conflitos locais',
  },
  {
    id: 'conselheiro',
    translation: 'O Legislador',
    title: 'Conselheiro',
    subtitle: 'Autoridade máxima do reino',
    badge: '📜',
    description:
      'O número de cadeiras escala com a população do reino - ⌈membros ativos ÷ 10⌉ - e é recalculado a cada mudança relevante, abrindo eleição quando o reino cresce ou votação de exclusão quando encolhe.',
    role: 'Governo do território dentro dos limites do Dominatium: eleições, orçamento, missões regionais e mediação de disputas (Art. III/IV).',
    whoAreThey: 'Líderes eleitos pelos próprios membros do reino, sujeitos a impeachment pelos pares a qualquer momento.',
    motto: 'Consilium est Potentia (Conselho é Poder)',
    howToJoin: 'Eleito pelos membros do próprio país para o Conselho Régio, sem cadência fixa - ver o Regimento de Eleições.',
    accent: 'red',
    focus: 'Governo do reino',
    profile: 'Eleito, coletivo, sujeito a impeachment',
    coreActivity: 'Legislar, eleger Tribunos e vigiar o próprio reino',
  },
  {
    id: 'rex',
    translation: 'O Representante',
    title: 'Rex',
    subtitle: 'Voz do reino no Dominatium',
    badge: '🏰',
    description:
      'Obrigatoriamente um Conselheiro em exercício do próprio reino - vota conforme mandato do Conselho, nunca por opinião pessoal. Peso de voto proporcional à raiz quadrada da população, travado em 49% do total pra nenhum reino dominar sozinho.',
    role: 'Aprovação de emissão monetária, disputas entre reinos e votações de política global (Art. II).',
    whoAreThey: 'Um Conselheiro nomeado pelo próprio Conselho Régio pra representar o reino no Dominatium.',
    motto: 'Non rex sibi, sed regno (O Rex não é para si, mas para o reino)',
    howToJoin: 'Nomeado pelo Conselho Régio dentre seus próprios Conselheiros em exercício - exige assento de Conselheiro.',
    accent: 'violet',
    focus: 'Representação no Dominatium',
    profile: 'Mandatário, nunca opinião própria',
    coreActivity: 'Votar mandato do Conselho e auditar a moeda global',
  },
  {
    id: 'praetorian',
    translation: 'O Protetor',
    title: 'Guarda Pretoriana',
    subtitle: 'Corpo técnico de cibersegurança',
    badge: '🛡️',
    description:
      'Sem poder político - não delibera, não pune, não julga conduta. Atua sobre a superfície técnica (código, infraestrutura, credenciais, eventos e canais da comunidade) só a pedido de quem tem autoridade pra solicitar (Art. VII).',
    role: 'Auditoria de código, hardening de infraestrutura, resposta a incidente e proteção técnica de eleições e votações.',
    whoAreThey: 'Profissionais de cibersegurança, internos ou colaboradores externos contratados especificamente pro papel.',
    motto: 'Custodes Arcanorum (Guardiões)',
    howToJoin: 'Nomeação direta do Rex do reino do indicado, pelo seu painel na Central do Rex - sem indicação do Conselho nem etapa de ratificação.',
    focus: 'Segurança técnica, nunca decisória',
    profile: 'Técnico, reativo a pedido de autoridade',
    coreActivity: 'Auditar, defender e responder a incidente',
  },
];
