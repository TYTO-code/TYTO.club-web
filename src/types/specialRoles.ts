export interface SpecialRole {
  id: string;
  title: string;
  subtitle: string;
  translation: string;
  badge: string;
  description: string;
  role: string;
  whoAreThey: string;
  motto: string;
  howToJoin: string;
  colorClass: string;
}

export const specialRolesData: SpecialRole[] = [
  {
    id: 'dux',
    title: 'Dux Vecturium',
    subtitle: 'Os Guias da Jornada',
    translation: 'Líder da Condução / Guia das Rotas',
    badge: '🔱',
    description: 'Os pilares de sustentação do nosso clube. Membros que carregam este título detêm não apenas o conhecimento técnico, mas possuem a nobre missão de iluminar o caminho dos mais novos.',
    role: 'Mentoria ativa, criação de conteúdos educacionais, auxílio em dúvidas complexas e recepção de novos membros.',
    whoAreThey: 'Membros de alta experiência prática que voluntariamente se comprometem com o crescimento coletivo da comunidade.',
    motto: 'Docendo discimus (Aprender ensinando)',
    howToJoin: 'Concedido pela administração aos membros que demonstram consistência em ajudar o próximo, clareza técnica e didática excepcional no dia a dia.',
    colorClass: 'border-amber-500/30 shadow-amber-500/10 text-amber-400 bg-amber-500/5'
  },
  {
    id: 'guard',
    title: 'Guarda Pretoriana',
    subtitle: 'A Elite da Cybersegurança',
    translation: 'Guardiões Imperiais',
    badge: '⚔️',
    description: 'Inspirada na unidade de elite responsável pela proteção do alto escalão Romano. A Guarda Pretoriana é composta pelas mentes mais afiadas do clube em segurança da informação.',
    role: 'Liderar operações de Cybersegurança, representar o clube em campeonatos de CTF, auditar projetos internos e pesquisar vulnerabilidades.',
    whoAreThey: 'Especialistas em Red Team, Blue Team, criptografia, engenharia reversa e análise de malware. A ponta de lança técnica.',
    motto: 'Custodes Arcanorum (Os Guardiões dos Segredos)',
    howToJoin: 'Estritamente meritocrático. Passar por desafios técnicos (CTFs) específicos do clube ou ser indicado unanimemente pelos membros atuais da Guarda.',
    colorClass: 'border-red-500/30 shadow-red-500/10 text-red-400 bg-red-500/5'
  }
];
