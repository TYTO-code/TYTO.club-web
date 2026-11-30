/**
 * Catálogo público de produtos da TYTO (página `/produtos`, sem login).
 *
 * Lista estática de propósito: muda pouco e não depende de ninguém logado. Se um dia precisar ser
 * editada pelo Conselho sem deploy, ela vira coleção no Firestore servida pela `TYTO.club-API`
 * (mesmo formato de `Product`), e esta lista passa a ser só o padrão de reserva.
 *
 * Texto voltado para quem está de fora: sem nome de repositório, sem detalhe interno de infraestrutura.
 */

export type ProductStatus = 'disponivel' | 'beta' | 'desenvolvimento';

export type ProductCategory = 'plataforma' | 'comunidade' | 'comercial' | 'integracoes';

export interface ProductLink {
  label: string;
  /** Rota do próprio site (começa com `/`) ou URL externa `https://`. */
  href: string;
}

export interface Product {
  id: string;
  name: string;
  /** Uma linha: o que é. */
  tagline: string;
  /** Duas ou três frases: para quem é e o que faz. */
  description: string;
  category: ProductCategory;
  status: ProductStatus;
  highlights: string[];
  link?: ProductLink;
}

export const PRODUCT_CATEGORIES: { id: ProductCategory; title: string; description: string }[] = [
  {
    id: 'plataforma',
    title: 'Plataforma do clube',
    description: 'Onde o membro entra, cumpre missões, sobe de patente e participa das decisões.',
  },
  {
    id: 'comunidade',
    title: 'Comunidade e segurança',
    description: 'A frente técnica da TYTO: cibersegurança aplicada, agentes e ferramentas para quem desenvolve.',
  },
  {
    id: 'comercial',
    title: 'Comercial',
    description: 'Ferramentas que ajudam os projetos dos membros a encontrar clientes e a se organizar.',
  },
  {
    id: 'integracoes',
    title: 'Integrações',
    description: 'O clube fora do site: no Discord, no celular e na caixa de e-mail.',
  },
];

export const PRODUCTS: Product[] = [
  {
    id: 'tyto-club',
    name: 'TYTO.club',
    tagline: 'A plataforma do clube',
    description:
      'Cada membro começa como Neófito e cresce cumprindo missões reais. O XP vira patente, que nunca regride, e as Dracmas, a moeda do clube, pagam e recompensam o trabalho nos projetos.',
    category: 'plataforma',
    status: 'disponivel',
    highlights: ['Missões e XP', '19 patentes', 'Dracmas', 'Projetos e equipes'],
    link: { label: 'Entrar', href: '/login' },
  },
  {
    id: 'mapa-polis',
    name: 'Mapa das Pólis',
    tagline: 'O clube espalhado pelo mundo',
    description:
      'Um globo interativo em que cada cidade com membros é uma Pólis. Missões concluídas pulsam no mapa e desafios entre cidades viram arcos de luz.',
    category: 'plataforma',
    status: 'disponivel',
    highlights: ['Globo interativo', 'Versão pública', 'Posições aproximadas'],
    link: { label: 'Ver o mapa', href: '/mapa' },
  },
  {
    id: 'governanca',
    name: 'Conselho e Eleições',
    tagline: 'Governança dentro da plataforma',
    description:
      'Tribunos e Conselheiros são eleitos com voto secreto e apuração automática. Quem decide recebe numa caixa só tudo o que ainda precisa votar.',
    category: 'plataforma',
    status: 'disponivel',
    highlights: ['Voto secreto', 'Apuração automática', 'Caixa de pendências'],
    link: { label: 'Ver a hierarquia', href: '/hierarquia' },
  },
  {
    id: 'duelos',
    name: 'Duelos',
    tagline: 'Desafios entre membros, com aposta',
    description:
      'Um membro desafia outro em código, hacking ou outra disputa e os dois apostam Dracmas. O resultado é confirmado pelos dois ou arbitrado pelo Conselho.',
    category: 'plataforma',
    status: 'beta',
    highlights: ['Aposta em Dracmas', 'Arbitragem do Conselho', 'Aparece no mapa'],
  },
  {
    id: 'tyto-code',
    name: 'TYTO.CODE',
    tagline: 'Comunidade técnica de segurança',
    description:
      'Rede de desenvolvedores e profissionais de segurança focada em hardening, LGPD e proteção contra clonagem de perfil no mercado brasileiro, com a Guarda Pretoriana como equipe própria de resposta.',
    category: 'comunidade',
    status: 'disponivel',
    highlights: ['Guarda Pretoriana', 'Hardening', 'LGPD'],
    link: { label: 'Conhecer', href: '/comunidade' },
  },
  {
    id: 'skills',
    name: 'Skills TYTO',
    tagline: 'Os padrões do clube dentro do Claude Code',
    description:
      'Pacotes de instruções que levam a identidade visual e os padrões técnicos da TYTO para qualquer projeto, sem instalar nada no repositório do cliente.',
    category: 'comunidade',
    status: 'disponivel',
    highlights: ['Claude Code', 'Identidade visual', 'Padrões técnicos'],
    link: { label: 'Ver skills', href: '/skills' },
  },
  {
    id: 'agentes',
    name: 'Agentes TYTO',
    tagline: 'Agentes que propõem, pessoas que decidem',
    description:
      'Agentes que cuidam de rotinas do clube, como triagem, auditoria, prazos e pesquisa de mercado. Eles sugerem e registram; a decisão fica sempre com uma pessoa.',
    category: 'comunidade',
    status: 'desenvolvimento',
    highlights: ['Auditoria', 'Pesquisa de mercado', 'Propõe, não decide'],
  },
  {
    id: 'mercurio',
    name: 'Mercúrio',
    tagline: 'Geração de leads para os projetos',
    description:
      'Encontra empresas no perfil de cliente ideal de cada projeto, qualifica com dados públicos e entrega a lista aos vendedores, com os contatos sempre mascarados.',
    category: 'comercial',
    status: 'beta',
    highlights: ['Perfil de cliente ideal', 'Dados públicos', 'Privacidade (LGPD)'],
  },
  {
    id: 'employer',
    name: 'TYTO Colaboradores',
    tagline: 'Gestão de equipe simples',
    description:
      'Cadastro e painel de colaboradores com edição direta na tabela, hierarquia de gestores e atualização em tempo real para todo o time.',
    category: 'comercial',
    status: 'beta',
    highlights: ['Tempo real', 'Cadastro em etapas', 'Gestores'],
  },
  {
    id: 'atena',
    name: 'Atena',
    tagline: 'A oráculo do clube no Discord',
    description:
      'Bot do Discord que espelha a plataforma: transforma patentes em cargos, anuncia promoções e organiza reuniões e eventos da comunidade.',
    category: 'integracoes',
    status: 'beta',
    highlights: ['Cargos por patente', 'Anúncios', 'Reuniões e eventos'],
  },
  {
    id: 'ponte-discord',
    name: 'Ponte Discord',
    tagline: 'O Discord dentro do navegador',
    description:
      'Mensagens de texto e chamadas de voz do servidor do clube direto pelo site, sem precisar do aplicativo do Discord.',
    category: 'integracoes',
    status: 'beta',
    highlights: ['Texto', 'Voz', 'Sem instalar nada'],
  },
  {
    id: 'app-mobile',
    name: 'App TYTO',
    tagline: 'O clube no celular',
    description:
      'Aplicativo Android com perfil e patente, missões, duelos, projetos e notificações, usando a mesma conta do site. Exclusivo para membros.',
    category: 'integracoes',
    status: 'beta',
    highlights: ['Android', 'Mesma conta', 'Notificações'],
    link: { label: 'Baixar (membros)', href: '/app' },
  },
  {
    id: 'emails',
    name: 'Avisos por e-mail',
    tagline: 'O clube fala com cada membro',
    description:
      'E-mails de conta, avisos e comunicados do clube, respeitando as preferências de cada membro e sem mensagens repetidas.',
    category: 'integracoes',
    status: 'disponivel',
    highlights: ['Preferências do membro', 'Sem duplicar', 'Português e inglês'],
  },
];
