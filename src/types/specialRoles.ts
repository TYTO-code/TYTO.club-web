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
  colorClass: string;
  focus: string;
  profile: string;
  coreActivity: string;
}

export const specialRolesData: SpecialRole[] = [
  {
    id: 'dux',
    translation: 'O Guia',
    title: 'Dux Vecturium',
    subtitle: 'Mestres e Mentores de Elite',
    badge: '🔱',
    description: 'Responsáveis por guiar os membros nos projetos e no desenvolvimento de habilidades. Eles ganham Dracmas e Axios quando ajudam outros membros em atividades e missões. Dux pode ser pago diretamente pelos membros os quais ele ajudou.',
    role: 'Mentoria direta, facilitação de aprendizado e curadoria de conteúdos educacionais.',
    whoAreThey: 'Membros veteranos com didática impecável e histórico notável de ajuda ao próximo.',
    motto: 'Docendo discimus (Ensinando, aprendemos)',
    howToJoin: 'Indicação direta do conselho por engajamento e suporte exemplar na comunidade.',
    colorClass: 'border-amber-500/30 hover:border-amber-500/60 shadow-amber-950/10 text-amber-400',
    focus: 'Mentoria, Ensino e Comunidade',
    profile: 'Didático, Paciente e Experiente',
    coreActivity: 'Ajudar membros e criar trilhas'
  },
  {
    id: 'praetorian',
    translation: 'O Protetor',
    title: 'Guarda Pretoriana',
    subtitle: 'Defensores da Infraestrutura e CTFs',
    badge: '⚔️',
    description: 'A linha de frente da segurança digital do clube. Especialistas em encontrar vulnerabilidades antes que se tornem problemas.',
    role: 'Auditoria de código, segurança ofensiva/defensiva e liderança em times de CTF.',
    whoAreThey: 'Hunters, analistas de cybersegurança e entusiastas de hacking ético de alto nível.',
    motto: 'Custodes Arcanorum (Guardiões)',
    howToJoin: 'Vencer os desafios, torneios e invasão promovidos pela TYTO.',
    colorClass: 'border-red-500/30 hover:border-red-500/60 shadow-red-950/10 text-red-400',
    focus: 'Alta Performance e Cybersegurança',
    profile: 'Sarcastico, Técnico, Analítico e Competitivo',
    coreActivity: 'Resolver desafios complexos e CTFs'
  },
  {
    id: 'merchant',
    translation: 'O Negociador',
    title: 'Mercador',
    subtitle: 'Gestores de Parcerias e Vendedores',
    badge: '🪙',
    description: 'Responsáveis por expandir os horizontes financeiros e materiais do clube, fechando parcerias de peso e vantagens exclusivas.',
    role: 'Captação de investimentos, descontos em plataformas educacionais, conquista de novos clientes e eventos de networking.',
    whoAreThey: 'Membros com excelente comunicação, visão de negócios e conexões no mercado de tecnologia.',
    motto: 'Commercium et Progressus (Comércio e Progresso)',
    howToJoin: 'Trazer uma parceria validada, um cliente para a Softhouse ou Sturtup, ou investidor para o clube.',
    colorClass: 'border-emerald-500/30 hover:border-emerald-500/60 shadow-emerald-950/10 text-emerald-400',
    focus: 'Parcerias, Recursos e Benefícios',
    profile: 'Comunicativo, Persuasivo e Estratégico',
    coreActivity: 'Negociar demandas de clientes e trazer investimento'
  },
  {
    id: 'advisor',
    translation: 'O Estrategista',
    title: 'Conselheiro Superior',
    subtitle: 'Arquitetos de Governança e Mediação',
    badge: '📜',
    description: 'A mente diplomática do clube. Decidem os rumos de longo prazo e medeiam quaisquer conflitos internos com sabedoria.',
    role: 'Votação de diretrizes, mediação de disputas e planejamento estratégico do clube.',
    whoAreThey: 'Líderes natos reconhecidos por sua imparcialidade, ética e sabedoria prática.',
    motto: 'Consilium est Potentia (Conselho é Poder)',
    howToJoin: 'Eleito pelos membros do próprio país para o Conselho Régio, sem cadência fixa — ver o Regimento de Eleições.',
    colorClass: 'border-purple-500/30 hover:border-purple-500/60 shadow-purple-950/10 text-purple-400',
    focus: 'Estratégia, Ética e Governança',
    profile: 'Imparcial, Sábio e Moderador',
    coreActivity: 'Decidir diretrizes e mediar conflitos'
  },
  {
    id: 'archivist',
    translation: 'O Guardião',
    title: 'O Arquivista',
    subtitle: 'Curadores da Base de Conhecimento',
    badge: '📚',
    description: 'Evitam que o conhecimento e informações se perca no tempo. Organizam a Wiki, documentações de projetos e o histórico da comunidade.',
    role: 'Manutenção da Wiki interna, catalogação de papers e documentação técnica oficial.',
    whoAreThey: 'Entusiastas ou pesquisadores que amam organizar dados, escrever artigos e estruturar conhecimento.',
    motto: 'Scientia Scripta Manet (O Conhecimento Escrito Permanece)',
    howToJoin: 'Contribuir ativamente para a documentação e reestruturação da base de científica.',
    colorClass: 'border-blue-500/30 hover:border-blue-500/60 shadow-blue-950/10 text-blue-400',
    focus: 'Documentação, Wiki e Preservação',
    profile: 'Metódico, Organizado e Detalhista',
    coreActivity: 'Escrever artigos e estruturar a Wiki'
  },
  {
    id: 'herald',
    translation: 'O Arauto',
    title: 'Arauto',
    subtitle: 'Líderes de Comunicação e Marketing',
    badge: '📢',
    description: 'A voz oficial do clube para o mundo exterior. Transformam conquistas técnicas em engajamento público e eventos massivos.',
    role: 'Gestão de redes sociais, apresentações públicas, redação de newsletters e relações públicas.',
    whoAreThey: 'Dominam a arte da criação de conteúdo, gravação de podcasts ou palestras.',
    motto: 'Vox Populi, Vox Clarior (A Voz do Povo, a Voz mais Clara)',
    howToJoin: 'Processo seletivo focado na criação de conteúdo técnico e oratória.',
    colorClass: 'border-pink-500/30 hover:border-pink-500/60 shadow-pink-950/10 text-pink-400',
    focus: 'Divulgação, Comunicação e Criação de Conteúdo',
    profile: 'Criativo, Extrovertido e Carismático',
    coreActivity: 'Divulgar o atividades e apresentar eventos'
  },
  {
    id: 'alchemist',
    translation: 'O Inovador',
    title: 'Alquimista de Laboratório',
    subtitle: 'Pesquisa, Desenvolvimento e Inovação',
    badge: '🧪',
    description: 'Vivem no futuro. Responsáveis por testar ferramentas e por criarem ou administrarem papers e posições acadêmicas da comunidade.',
    role: 'Desenvolvimento de MVPs inovadores, testes de ferramentas e relatórios de viabilidade técnica.',
    whoAreThey: 'Desenvolvedores e pesquisadores visionários que levam a inovação a comunidade.',
    motto: 'Ars Magna Lucis (A Grande Arte da Luz)',
    howToJoin: 'Apresentar um projeto disruptivo ou pesquisa inovadora.',
    colorClass: 'border-cyan-500/30 hover:border-cyan-500/60 shadow-cyan-950/10 text-cyan-400',
    focus: 'Pesquisa, IAs e Tecnologias Futuras',
    profile: 'Inovador, Curioso e Disruptivo',
    coreActivity: 'Criar MVPs experimentais e testar ferramentas'
  },
  {
    id: 'smith',
    translation: 'O Construtor',
    title: 'Forjador do Caos',
    subtitle: 'Engenheiros de Infraestrutura e DevOps',
    badge: '🔨',
    description: 'Mantêm as engrenagens funcionando. Eles controlam os servidores, os bots automáticos do Discord/Slack e os pipelines de CI/CD.',
    role: 'Orquestração de servidores, automação de processos internos e deploy de aplicações do clube.',
    whoAreThey: 'Sysadmins, engenheiros de Cloud e malucos do terminal Linux.',
    motto: 'Fabri Fabricando Fumus (Forjando sob a Fumaça)',
    howToJoin: 'Manter a estabilidade dos sistemas do clube voluntariamente por mais de 6 meses.',
    colorClass: 'border-orange-500/30 hover:border-orange-500/60 shadow-orange-950/10 text-orange-400',
    focus: 'Infraestrutura, Cloud e Automações',
    profile: 'Resiliente, Focado e Pragmático',
    coreActivity: 'Manter servidores ativos e criar bots'
  }
];