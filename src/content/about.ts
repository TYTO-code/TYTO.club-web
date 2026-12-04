/**
 * Textos da página pública "O que é a TYTO" (`/sobre`), em pt, en e es. Só descreve o que a
 * plataforma e os regulamentos (`docs/`) já fazem: nada de número inventado. A quantidade de
 * patentes e os nomes da primeira e da última vêm de `CLAN_TIERS` ({count}, {first}, {last}).
 * Para mudar uma frase, mude nos três idiomas; `src/utils/about.test.ts` falha se faltar algum.
 */

export type AboutPillarId = 'missions' | 'tiers' | 'dracmas' | 'projects' | 'polis' | 'government';

export const ABOUT_PILLARS: AboutPillarId[] = ['missions', 'tiers', 'dracmas', 'projects', 'polis', 'government'];

export interface AboutContent {
  kicker: string;
  title: string;
  lead: string;
  ctaJoin: string;
  ctaMember: string;
  howTitle: string;
  howLead: string;
  pillars: Record<AboutPillarId, { title: string; text: string }>;
  whoTitle: string;
  whoText: string;
  notTitle: string;
  notText: string;
  joinTitle: string;
  joinSteps: string[];
  ctaMap: string;
  ctaHierarchy: string;
  ctaProducts: string;
}

const pt: AboutContent = {
  kicker: 'O que é a TYTO',
  title: 'Um clube de tecnologia em que o trabalho vira patente, moeda e voto.',
  lead:
    'A TYTO reúne pessoas que constroem tecnologia: quem programa, pesquisa, desenha ou vende. Os membros cumprem missões em projetos reais, sobem de patente pelo que entregam e decidem juntos os rumos do clube.',
  ctaJoin: 'Quero fazer parte',
  ctaMember: 'Já sou membro',
  howTitle: 'Como funciona',
  howLead: 'O clube é organizado como um reino. Cada peça abaixo já funciona na plataforma.',
  pillars: {
    missions: {
      title: 'Missões',
      text: 'Tarefas de projetos reais ou da comunidade. Cumprir uma missão dá XP e, quando ela tem recompensa, Dracmas.',
    },
    tiers: {
      title: 'XP e patentes',
      text: 'O XP sobe a sua patente, de {first} a {last}, em {count} patamares. Patente conquistada não se perde.',
    },
    dracmas: {
      title: 'Dracmas',
      text: 'A moeda interna do clube. Paga missões, a mensalidade da conta e doações ao Pote do reino, e toda movimentação fica registrada.',
    },
    projects: {
      title: 'Projetos',
      text: 'Equipes com líder, sócios e colaboradores que constroem produtos de verdade. Quem cresce no clube pode liderar um.',
    },
    polis: {
      title: 'Pólis e reinos',
      text: 'Cada membro pertence a uma Pólis, a sua cidade, dentro de um reino, o seu país. O mapa mostra onde a TYTO está.',
    },
    government: {
      title: 'Governo eleito',
      text: 'Tribunos cuidam das Pólis, o Conselho Régio governa cada reino e o Rex o representa. Os cargos são eleitos e podem ser destituídos.',
    },
  },
  whoTitle: 'Para quem é',
  whoText:
    'Para quem quer aprender fazendo, mostrar trabalho com evidência e construir junto com outras pessoas. Não é preciso já ser sênior: todo mundo começa na primeira patente.',
  notTitle: 'O que a TYTO não é',
  notText:
    'Não é curso nem emprego. XP e Dracmas são reconhecimento dentro do clube, não salário. O que vale é o que você entrega e o que aprende no caminho.',
  joinTitle: 'Como entrar',
  joinSteps: [
    'Envie sua candidatura contando o que você faz.',
    'Com a conta criada, você começa como {first}, completa o perfil e aceita a primeira missão.',
    'A partir daí, cada entrega conta: XP, patente e, com o tempo, projetos e cargos.',
  ],
  ctaMap: 'Ver onde a TYTO está',
  ctaHierarchy: 'Ver as patentes',
  ctaProducts: 'Ver os produtos',
};

const en: AboutContent = {
  kicker: 'What TYTO is',
  title: 'A tech club where your work turns into rank, currency and a vote.',
  lead:
    'TYTO brings together people who build technology: those who code, research, design or sell. Members take on missions in real projects, rank up through what they deliver and decide the club’s direction together.',
  ctaJoin: 'I want to join',
  ctaMember: 'I’m already a member',
  howTitle: 'How it works',
  howLead: 'The club is organized like a kingdom. Every piece below already works on the platform.',
  pillars: {
    missions: {
      title: 'Missions',
      text: 'Tasks from real projects or from the community. Completing a mission earns XP and, when it carries a reward, Dracmas.',
    },
    tiers: {
      title: 'XP and ranks',
      text: 'XP raises your rank, from {first} to {last}, across {count} tiers. A rank you earn is never taken away.',
    },
    dracmas: {
      title: 'Dracmas',
      text: 'The club’s internal currency. It pays for missions, the monthly account fee and donations to the kingdom’s Pot, and every movement is recorded.',
    },
    projects: {
      title: 'Projects',
      text: 'Teams with a leader, partners and contributors building real products. Anyone who grows in the club can lead one.',
    },
    polis: {
      title: 'Polis and kingdoms',
      text: 'Every member belongs to a Polis, their city, inside a kingdom, their country. The map shows where TYTO is.',
    },
    government: {
      title: 'Elected government',
      text: 'Tribunes look after each Polis, the Royal Council governs each kingdom and the Rex represents it. Offices are elected and can be removed.',
    },
  },
  whoTitle: 'Who it’s for',
  whoText:
    'For people who want to learn by doing, show their work with evidence and build together with others. You don’t need to be senior: everyone starts at the first rank.',
  notTitle: 'What TYTO is not',
  notText:
    'It isn’t a course or a job. XP and Dracmas are recognition inside the club, not a salary. What counts is what you deliver and what you learn along the way.',
  joinTitle: 'How to join',
  joinSteps: [
    'Send your application telling us what you do.',
    'Once your account is created, you start as {first}, complete your profile and accept your first mission.',
    'From then on, every delivery counts: XP, rank and, over time, projects and offices.',
  ],
  ctaMap: 'See where TYTO is',
  ctaHierarchy: 'See the ranks',
  ctaProducts: 'See the products',
};

const es: AboutContent = {
  kicker: 'Qué es TYTO',
  title: 'Un club de tecnología donde el trabajo se convierte en rango, moneda y voto.',
  lead:
    'TYTO reúne a personas que construyen tecnología: quienes programan, investigan, diseñan o venden. Los miembros cumplen misiones en proyectos reales, suben de rango por lo que entregan y deciden juntos el rumbo del club.',
  ctaJoin: 'Quiero formar parte',
  ctaMember: 'Ya soy miembro',
  howTitle: 'Cómo funciona',
  howLead: 'El club está organizado como un reino. Cada pieza de abajo ya funciona en la plataforma.',
  pillars: {
    missions: {
      title: 'Misiones',
      text: 'Tareas de proyectos reales o de la comunidad. Cumplir una misión da XP y, cuando tiene recompensa, Dracmas.',
    },
    tiers: {
      title: 'XP y rangos',
      text: 'El XP sube tu rango, de {first} a {last}, en {count} niveles. Un rango conquistado no se pierde.',
    },
    dracmas: {
      title: 'Dracmas',
      text: 'La moneda interna del club. Paga misiones, la cuota mensual de la cuenta y donaciones al Bote del reino, y cada movimiento queda registrado.',
    },
    projects: {
      title: 'Proyectos',
      text: 'Equipos con líder, socios y colaboradores que construyen productos de verdad. Quien crece en el club puede liderar uno.',
    },
    polis: {
      title: 'Polis y reinos',
      text: 'Cada miembro pertenece a una Polis, su ciudad, dentro de un reino, su país. El mapa muestra dónde está TYTO.',
    },
    government: {
      title: 'Gobierno electo',
      text: 'Los Tribunos cuidan de cada Polis, el Consejo Real gobierna cada reino y el Rex lo representa. Los cargos son electos y pueden ser destituidos.',
    },
  },
  whoTitle: 'Para quién es',
  whoText:
    'Para quien quiere aprender haciendo, mostrar su trabajo con evidencia y construir junto a otras personas. No hace falta ser senior: todos empiezan en el primer rango.',
  notTitle: 'Lo que TYTO no es',
  notText:
    'No es un curso ni un empleo. El XP y los Dracmas son reconocimiento dentro del club, no un salario. Lo que cuenta es lo que entregas y lo que aprendes en el camino.',
  joinTitle: 'Cómo entrar',
  joinSteps: [
    'Envía tu candidatura contando a qué te dedicas.',
    'Con la cuenta creada, empiezas como {first}, completas tu perfil y aceptas tu primera misión.',
    'Desde ahí, cada entrega cuenta: XP, rango y, con el tiempo, proyectos y cargos.',
  ],
  ctaMap: 'Ver dónde está TYTO',
  ctaHierarchy: 'Ver los rangos',
  ctaProducts: 'Ver los productos',
};

export const ABOUT_CONTENT: Record<'pt' | 'en' | 'es', AboutContent> = { pt, en, es };
