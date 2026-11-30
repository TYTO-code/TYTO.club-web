/**
 * Textos do onboarding do membro novo, em pt, en e es. Só texto: a estrutura (ordem, ids, rotas) fica
 * em `src/data/onboarding.ts`. Para mudar uma frase, mude aqui nos três idiomas; o teste
 * `src/utils/onboarding.test.ts` falha se faltar algum texto.
 */
import type {
  ChecklistItem,
  FirstVisitTipId,
  OnboardingExperience,
  OnboardingGoal,
  TourStepId,
} from '../data/onboarding';

export interface OnboardingContent {
  welcome: {
    eyebrow: string;
    title: string;
    promise: string;
    start: string;
    skip: string;
  };
  questions: {
    title: string;
    hint: string;
    goalQuestion: string;
    experienceQuestion: string;
    goals: Record<OnboardingGoal, string>;
    experience: Record<OnboardingExperience, string>;
    continue: string;
    skip: string;
    back: string;
  };
  tour: {
    steps: Record<TourStepId, { title: string; text: string }>;
    next: string;
    back: string;
    done: string;
    skip: string;
    progress: string;
  };
  checklist: {
    title: string;
    activated: string;
    progress: string;
    dismiss: string;
    suggestion: string;
    items: Record<ChecklistItem, { title: string; text: string; cta: string }>;
  };
  tips: Record<FirstVisitTipId, { title: string; text: string }> & { gotIt: string; label: string };
  help: {
    button: string;
    replayTour: string;
    fullGuide: string;
    showChecklist: string;
    restart: string;
    restartDone: string;
  };
  empty: {
    activeContractsTitle: string;
    activeContractsText: string;
    activeContractsCta: string;
    completedTitle: string;
    completedCta: string;
  };
  errors: {
    save: string;
  };
}

const pt: OnboardingContent = {
  welcome: {
    eyebrow: 'Bem-vindo à TYTO',
    title: 'Seu primeiro acesso',
    promise:
      'A TYTO é um clube de tecnologia onde você sobe de patente cumprindo missões reais, ganha Dracmas e constrói projetos com a comunidade.',
    start: 'Começar tour',
    skip: 'Pular',
  },
  questions: {
    title: 'Duas perguntas rápidas',
    hint: 'Servem só para sugerir por onde começar. Pode pular.',
    goalQuestion: 'O que você mais quer aqui?',
    experienceQuestion: 'Como está sua experiência com tecnologia?',
    goals: {
      learn: 'Aprender e estudar',
      build: 'Construir projetos',
      community: 'Conhecer pessoas',
      earn: 'Cumprir missões e ganhar Dracmas',
    },
    experience: {
      starting: 'Estou começando',
      junior: 'Já trabalho ou estudo na área',
      experienced: 'Tenho bastante experiência',
    },
    continue: 'Continuar',
    skip: 'Pular perguntas',
    back: 'Voltar',
  },
  tour: {
    steps: {
      'tour-economy': {
        title: 'Seus Dracmas',
        text: 'Dracmas são a moeda da TYTO. Você ganha cumprindo missões e usa para transferir, apostar em duelos e investir.',
      },
      'tour-contracts': {
        title: 'Seus contratos',
        text: 'Toda missão que você aceita vira um contrato aqui. Ao concluir, você ganha XP e Dracmas.',
      },
      'tour-achievements': {
        title: 'Conquistas',
        text: 'Marcos da sua jornada aparecem aqui sozinhos, conforme você participa.',
      },
      'tour-shortcuts': {
        title: 'Áreas de trabalho',
        text: 'Projetos, estudos e ferramentas de desenvolvedor ficam a um clique daqui.',
      },
      'tour-help': {
        title: 'Ajuda quando precisar',
        text: 'Neste botão você refaz este tour, abre o guia completo e volta ao seu checklist.',
      },
    },
    next: 'Próximo',
    back: 'Voltar',
    done: 'Concluir',
    skip: 'Pular tour',
    progress: '{current} de {total}',
  },
  checklist: {
    title: 'Primeiros passos',
    activated: 'Pronto! Você já está jogando de verdade.',
    progress: '{done} de {total} concluídos',
    dismiss: 'Esconder checklist',
    suggestion: 'Sugestão para você',
    items: {
      profile: {
        title: 'Complete seu perfil',
        text: 'Foto, uma tecnologia que você usa e um link (GitHub, LinkedIn ou site).',
        cta: 'Editar perfil',
      },
      first_mission: {
        title: 'Aceite sua primeira missão',
        text: 'Escolha uma missão no quadro e aceite o contrato.',
        cta: 'Ver missões',
      },
      tour: {
        title: 'Faça o tour',
        text: 'Um minuto pelas áreas principais.',
        cta: 'Fazer tour',
      },
      explore_map: {
        title: 'Explore o Mapa das Pólis',
        text: 'Veja onde a comunidade está e o que acontece em cada cidade.',
        cta: 'Abrir mapa',
      },
    },
  },
  tips: {
    label: 'Dica',
    gotIt: 'Entendi',
    missions: {
      title: 'Quadro de missões',
      text: 'Abra uma missão para ver recompensa e prazo. Ao aceitar, ela vira um contrato no seu Domus.',
    },
    map: {
      title: 'Mapa das Pólis',
      text: 'Cada ponto é uma cidade com membros. Selecione um ponto para ver a Pólis e o que acontece nela.',
    },
    wallet: {
      title: 'Carteira',
      text: 'Aqui ficam seu saldo, o extrato e as transferências de Dracmas.',
    },
    projects: {
      title: 'Projetos',
      text: 'Projetos reúnem membros com líder e sócios. Entre em um para ter missões do projeto.',
    },
    duels: {
      title: 'Duelos',
      text: 'Desafie outro membro apostando Dracmas. O resultado é confirmado pelos dois, e o Conselho arbitra disputas.',
    },
    study: {
      title: 'Estudos',
      text: 'Guarde links das suas notas (GitHub, Notion, Obsidian) e organize por tags.',
    },
  },
  help: {
    button: 'Ajuda',
    replayTour: 'Refazer tour',
    fullGuide: 'Guia completo da plataforma',
    showChecklist: 'Mostrar primeiros passos',
    restart: 'Recomeçar boas-vindas',
    restartDone: 'Boas-vindas reiniciadas.',
  },
  empty: {
    activeContractsTitle: 'Nenhum contrato ativo',
    activeContractsText: 'Comece por aqui: aceite uma missão para ganhar XP e Dracmas.',
    activeContractsCta: 'Ver missões',
    completedTitle: 'Nenhuma missão concluída ainda',
    completedCta: 'Escolher uma missão',
  },
  errors: {
    save: 'Não foi possível salvar seu progresso agora. Tente de novo em instantes.',
  },
};

const en: OnboardingContent = {
  welcome: {
    eyebrow: 'Welcome to TYTO',
    title: 'Your first visit',
    promise:
      'TYTO is a tech club where you rank up by completing real missions, earn Dracmas and build projects with the community.',
    start: 'Start tour',
    skip: 'Skip',
  },
  questions: {
    title: 'Two quick questions',
    hint: 'They only help us suggest where to start. You can skip.',
    goalQuestion: 'What do you want most here?',
    experienceQuestion: 'How much tech experience do you have?',
    goals: {
      learn: 'Learn and study',
      build: 'Build projects',
      community: 'Meet people',
      earn: 'Complete missions and earn Dracmas',
    },
    experience: {
      starting: "I'm just starting",
      junior: 'I already work or study in tech',
      experienced: "I'm very experienced",
    },
    continue: 'Continue',
    skip: 'Skip questions',
    back: 'Back',
  },
  tour: {
    steps: {
      'tour-economy': {
        title: 'Your Dracmas',
        text: "Dracmas are TYTO's currency. You earn them by completing missions and use them to transfer, bet on duels and invest.",
      },
      'tour-contracts': {
        title: 'Your contracts',
        text: 'Every mission you accept becomes a contract here. When you finish it, you earn XP and Dracmas.',
      },
      'tour-achievements': {
        title: 'Achievements',
        text: 'Milestones of your journey show up here on their own as you take part.',
      },
      'tour-shortcuts': {
        title: 'Workspaces',
        text: 'Projects, studies and developer tools are one click away from here.',
      },
      'tour-help': {
        title: 'Help when you need it',
        text: 'Use this button to replay this tour, open the full guide and get back to your checklist.',
      },
    },
    next: 'Next',
    back: 'Back',
    done: 'Finish',
    skip: 'Skip tour',
    progress: '{current} of {total}',
  },
  checklist: {
    title: 'First steps',
    activated: "Done! You're really playing now.",
    progress: '{done} of {total} done',
    dismiss: 'Hide checklist',
    suggestion: 'Suggested for you',
    items: {
      profile: {
        title: 'Complete your profile',
        text: 'A photo, one technology you use and a link (GitHub, LinkedIn or website).',
        cta: 'Edit profile',
      },
      first_mission: {
        title: 'Accept your first mission',
        text: 'Pick a mission on the board and accept the contract.',
        cta: 'See missions',
      },
      tour: {
        title: 'Take the tour',
        text: 'One minute through the main areas.',
        cta: 'Take tour',
      },
      explore_map: {
        title: 'Explore the Polis Map',
        text: 'See where the community is and what happens in each city.',
        cta: 'Open map',
      },
    },
  },
  tips: {
    label: 'Tip',
    gotIt: 'Got it',
    missions: {
      title: 'Mission board',
      text: 'Open a mission to see its reward and deadline. Once accepted, it becomes a contract on your Domus.',
    },
    map: {
      title: 'Polis Map',
      text: 'Each dot is a city with members. Select one to see the Polis and what is going on there.',
    },
    wallet: {
      title: 'Wallet',
      text: 'Your balance, statement and Dracma transfers live here.',
    },
    projects: {
      title: 'Projects',
      text: 'Projects bring members together with a leader and partners. Join one to get project missions.',
    },
    duels: {
      title: 'Duels',
      text: 'Challenge another member with a Dracma bet. Both confirm the result, and the Council settles disputes.',
    },
    study: {
      title: 'Studies',
      text: 'Save links to your notes (GitHub, Notion, Obsidian) and organize them with tags.',
    },
  },
  help: {
    button: 'Help',
    replayTour: 'Replay tour',
    fullGuide: 'Full platform guide',
    showChecklist: 'Show first steps',
    restart: 'Restart welcome',
    restartDone: 'Welcome restarted.',
  },
  empty: {
    activeContractsTitle: 'No active contracts',
    activeContractsText: 'Start here: accept a mission to earn XP and Dracmas.',
    activeContractsCta: 'See missions',
    completedTitle: 'No completed missions yet',
    completedCta: 'Pick a mission',
  },
  errors: {
    save: "We couldn't save your progress right now. Please try again shortly.",
  },
};

const es: OnboardingContent = {
  welcome: {
    eyebrow: 'Bienvenido a TYTO',
    title: 'Tu primer acceso',
    promise:
      'TYTO es un club de tecnología donde subes de rango cumpliendo misiones reales, ganas Dracmas y construyes proyectos con la comunidad.',
    start: 'Empezar tour',
    skip: 'Omitir',
  },
  questions: {
    title: 'Dos preguntas rápidas',
    hint: 'Solo sirven para sugerirte por dónde empezar. Puedes omitirlas.',
    goalQuestion: '¿Qué es lo que más quieres aquí?',
    experienceQuestion: '¿Cuánta experiencia tienes en tecnología?',
    goals: {
      learn: 'Aprender y estudiar',
      build: 'Construir proyectos',
      community: 'Conocer gente',
      earn: 'Cumplir misiones y ganar Dracmas',
    },
    experience: {
      starting: 'Estoy empezando',
      junior: 'Ya trabajo o estudio en el área',
      experienced: 'Tengo mucha experiencia',
    },
    continue: 'Continuar',
    skip: 'Omitir preguntas',
    back: 'Volver',
  },
  tour: {
    steps: {
      'tour-economy': {
        title: 'Tus Dracmas',
        text: 'Los Dracmas son la moneda de TYTO. Los ganas cumpliendo misiones y los usas para transferir, apostar en duelos e invertir.',
      },
      'tour-contracts': {
        title: 'Tus contratos',
        text: 'Cada misión que aceptas se convierte aquí en un contrato. Al terminarla, ganas XP y Dracmas.',
      },
      'tour-achievements': {
        title: 'Logros',
        text: 'Los hitos de tu recorrido aparecen aquí solos a medida que participas.',
      },
      'tour-shortcuts': {
        title: 'Áreas de trabajo',
        text: 'Proyectos, estudios y herramientas de desarrollo están a un clic desde aquí.',
      },
      'tour-help': {
        title: 'Ayuda cuando la necesites',
        text: 'En este botón repites este tour, abres la guía completa y vuelves a tu checklist.',
      },
    },
    next: 'Siguiente',
    back: 'Volver',
    done: 'Terminar',
    skip: 'Omitir tour',
    progress: '{current} de {total}',
  },
  checklist: {
    title: 'Primeros pasos',
    activated: '¡Listo! Ya estás jugando de verdad.',
    progress: '{done} de {total} completados',
    dismiss: 'Ocultar checklist',
    suggestion: 'Sugerencia para ti',
    items: {
      profile: {
        title: 'Completa tu perfil',
        text: 'Foto, una tecnología que usas y un enlace (GitHub, LinkedIn o sitio web).',
        cta: 'Editar perfil',
      },
      first_mission: {
        title: 'Acepta tu primera misión',
        text: 'Elige una misión en el tablero y acepta el contrato.',
        cta: 'Ver misiones',
      },
      tour: {
        title: 'Haz el tour',
        text: 'Un minuto por las áreas principales.',
        cta: 'Hacer tour',
      },
      explore_map: {
        title: 'Explora el Mapa de las Polis',
        text: 'Mira dónde está la comunidad y qué pasa en cada ciudad.',
        cta: 'Abrir mapa',
      },
    },
  },
  tips: {
    label: 'Consejo',
    gotIt: 'Entendido',
    missions: {
      title: 'Tablero de misiones',
      text: 'Abre una misión para ver la recompensa y el plazo. Al aceptarla, se convierte en un contrato en tu Domus.',
    },
    map: {
      title: 'Mapa de las Polis',
      text: 'Cada punto es una ciudad con miembros. Selecciona uno para ver la Polis y lo que pasa en ella.',
    },
    wallet: {
      title: 'Cartera',
      text: 'Aquí están tu saldo, el extracto y las transferencias de Dracmas.',
    },
    projects: {
      title: 'Proyectos',
      text: 'Los proyectos reúnen miembros con un líder y socios. Únete a uno para tener misiones del proyecto.',
    },
    duels: {
      title: 'Duelos',
      text: 'Desafía a otro miembro apostando Dracmas. Ambos confirman el resultado y el Consejo arbitra las disputas.',
    },
    study: {
      title: 'Estudios',
      text: 'Guarda enlaces a tus notas (GitHub, Notion, Obsidian) y organízalos con etiquetas.',
    },
  },
  help: {
    button: 'Ayuda',
    replayTour: 'Repetir tour',
    fullGuide: 'Guía completa de la plataforma',
    showChecklist: 'Mostrar primeros pasos',
    restart: 'Reiniciar bienvenida',
    restartDone: 'Bienvenida reiniciada.',
  },
  empty: {
    activeContractsTitle: 'Ningún contrato activo',
    activeContractsText: 'Empieza aquí: acepta una misión para ganar XP y Dracmas.',
    activeContractsCta: 'Ver misiones',
    completedTitle: 'Aún no hay misiones completadas',
    completedCta: 'Elegir una misión',
  },
  errors: {
    save: 'No pudimos guardar tu progreso ahora. Inténtalo de nuevo en un momento.',
  },
};

export const ONBOARDING_CONTENT: Record<'pt' | 'en' | 'es', OnboardingContent> = { pt, en, es };
