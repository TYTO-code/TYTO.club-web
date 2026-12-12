/**
 * Textos da página `/trilhas` (trilhas do herói), em pt, en e es. O catálogo (trilhas, etapas e itens)
 * vem da TYTO.club-API já nos três idiomas; aqui ficam só os rótulos da tela.
 * Para mudar uma frase, mude nos três idiomas; `src/content/heroTrails.test.ts` falha se faltar algum.
 */
import type { HeroLang, HeroStageStatus } from '../types/heroTrails';

export interface HeroTrailsContent {
  title: string;
  lead: string;
  reference: string;
  loading: string;
  loadError: string;
  stagesDone: (done: number, total: number) => string;
  itemsDone: (percent: number) => string;
  back: string;
  status: Record<HeroStageStatus, string>;
  evidenceLabel: string;
  evidencePlaceholder: string;
  evidenceInvalid: string;
  noteLabel: string;
  submit: string;
  submitHint: string;
  memberTrailsTitle: string;
  memberTrailsEmpty: string;
  noRewardNote: string;
  treeLabel: string;
  points: string;
  pointsOf: (done: number, total: number) => string;
  branches: Record<'root' | 'prep' | 'trial' | 'return', string>;
  itemsOfStage: (done: number, total: number) => string;
  viewJourney: string;
  viewSkills: string;
  skillsLabel: string;
  skillDone: string;
  skillTodo: string;
  skillMark: string;
  skillUnmark: string;
  skillPick: string;
  skillBranch: string;
  mapLabel: string;
  hubLabel: string;
  hubHint: string;
  hubBack: string;
  mapHint: string;
}

export const HERO_TRAILS_CONTENT: Record<HeroLang, HeroTrailsContent> = {
  pt: {
    title: 'Trilhas do herói',
    lead:
      'Escolha uma área e acompanhe sua jornada. Marque cada item de conhecimento que você já domina e conclua a etapa quando estiver completa. Você não precisa provar nada para avançar; se quiser, compartilhe um link do que fez.',
    reference: 'Referência',
    loading: 'Carregando trilhas…',
    loadError: 'Não foi possível carregar as trilhas.',
    stagesDone: (done, total) => `${done} de ${total} etapas concluídas`,
    itemsDone: (percent) => `${percent}% dos itens marcados`,
    back: 'Todas as trilhas',
    status: {
      approved: 'Concluída',
      open: 'Em andamento',
    },
    evidenceLabel: 'Link do que você fez (opcional)',
    evidencePlaceholder: 'https://github.com/voce/projeto',
    evidenceInvalid: 'Se informar um link, use https:// (repositório, PR, site publicado, artigo…).',
    noteLabel: 'Observação (opcional)',
    submit: 'Concluir etapa',
    submitHint: 'Marque todos os itens da etapa para concluir.',
    memberTrailsTitle: 'Trilhas do herói',
    memberTrailsEmpty: 'Nenhuma etapa concluída ainda.',
    noRewardNote: 'As trilhas são reconhecimento: não dão XP nem Dracmas.',
    treeLabel: 'Árvore de habilidades',
    points: 'Pontos de habilidade',
    pointsOf: (done, total) => `${done} de ${total} itens`,
    branches: { root: 'Origem', prep: 'Preparação', trial: 'Provação', return: 'Retorno' },
    itemsOfStage: (done, total) => `${done}/${total} itens`,
    viewJourney: 'Jornada',
    viewSkills: 'Habilidades',
    skillsLabel: 'Árvore de habilidades por ramo',
    skillDone: 'dominada',
    skillTodo: 'ainda não marcada',
    skillMark: 'Marcar como dominada',
    skillUnmark: 'Desmarcar',
    skillPick: 'Toque numa habilidade para ver e marcar.',
    skillBranch: 'Ramo',
    mapLabel: 'Mapa geral das trilhas',
    hubLabel: 'Ramos da trilha',
    hubHint: 'Toque num ramo para ver as habilidades dele.',
    hubBack: 'Voltar aos ramos',
    mapHint: 'Toque num ramo para abrir a trilha.',
  },
  en: {
    title: 'Hero paths',
    lead:
      'Pick a field and follow your journey. Check each knowledge item you already master and finish the stage when it is complete. You do not have to prove anything to move forward; if you want, share a link to what you did.',
    reference: 'Reference',
    loading: 'Loading paths…',
    loadError: 'Could not load the paths.',
    stagesDone: (done, total) => `${done} of ${total} stages completed`,
    itemsDone: (percent) => `${percent}% of items checked`,
    back: 'All paths',
    status: {
      approved: 'Completed',
      open: 'In progress',
    },
    evidenceLabel: 'Link to what you did (optional)',
    evidencePlaceholder: 'https://github.com/you/project',
    evidenceInvalid: 'If you add a link, use https:// (repository, PR, live site, article…).',
    noteLabel: 'Note (optional)',
    submit: 'Complete stage',
    submitHint: 'Check every item in the stage to complete it.',
    memberTrailsTitle: 'Hero paths',
    memberTrailsEmpty: 'No completed stages yet.',
    noRewardNote: 'Paths are recognition only: they give no XP or Dracmas.',
    treeLabel: 'Skill tree',
    points: 'Skill points',
    pointsOf: (done, total) => `${done} of ${total} items`,
    branches: { root: 'Origin', prep: 'Preparation', trial: 'Trial', return: 'Return' },
    itemsOfStage: (done, total) => `${done}/${total} items`,
    viewJourney: 'Journey',
    viewSkills: 'Skills',
    skillsLabel: 'Skill tree by branch',
    skillDone: 'mastered',
    skillTodo: 'not checked yet',
    skillMark: 'Mark as mastered',
    skillUnmark: 'Unmark',
    skillPick: 'Tap a skill to see it and check it off.',
    skillBranch: 'Branch',
    mapLabel: 'Overview map of the paths',
    hubLabel: 'Branches of the path',
    hubHint: 'Tap a branch to see its skills.',
    hubBack: 'Back to branches',
    mapHint: 'Tap a branch to open the path.',
  },
  es: {
    title: 'Rutas del héroe',
    lead:
      'Elige un área y sigue tu recorrido. Marca cada elemento de conocimiento que ya dominas y concluye la etapa cuando esté completa. No necesitas demostrar nada para avanzar; si quieres, comparte un enlace de lo que hiciste.',
    reference: 'Referencia',
    loading: 'Cargando rutas…',
    loadError: 'No se pudieron cargar las rutas.',
    stagesDone: (done, total) => `${done} de ${total} etapas concluidas`,
    itemsDone: (percent) => `${percent}% de los elementos marcados`,
    back: 'Todas las rutas',
    status: {
      approved: 'Concluida',
      open: 'En curso',
    },
    evidenceLabel: 'Enlace de lo que hiciste (opcional)',
    evidencePlaceholder: 'https://github.com/tu/proyecto',
    evidenceInvalid: 'Si agregas un enlace, usa https:// (repositorio, PR, sitio publicado, artículo…).',
    noteLabel: 'Observación (opcional)',
    submit: 'Concluir etapa',
    submitHint: 'Marca todos los elementos de la etapa para concluirla.',
    memberTrailsTitle: 'Rutas del héroe',
    memberTrailsEmpty: 'Todavía no hay etapas concluidas.',
    noRewardNote: 'Las rutas son reconocimiento: no dan XP ni Dracmas.',
    treeLabel: 'Árbol de habilidades',
    points: 'Puntos de habilidad',
    pointsOf: (done, total) => `${done} de ${total} elementos`,
    branches: { root: 'Origen', prep: 'Preparación', trial: 'Prueba', return: 'Regreso' },
    itemsOfStage: (done, total) => `${done}/${total} elementos`,
    viewJourney: 'Recorrido',
    viewSkills: 'Habilidades',
    skillsLabel: 'Árbol de habilidades por rama',
    skillDone: 'dominada',
    skillTodo: 'aún sin marcar',
    skillMark: 'Marcar como dominada',
    skillUnmark: 'Desmarcar',
    skillPick: 'Toca una habilidad para verla y marcarla.',
    skillBranch: 'Rama',
    mapLabel: 'Mapa general de las rutas',
    hubLabel: 'Ramas de la ruta',
    hubHint: 'Toca una rama para ver sus habilidades.',
    hubBack: 'Volver a las ramas',
    mapHint: 'Toca una rama para abrir la ruta.',
  },
};
