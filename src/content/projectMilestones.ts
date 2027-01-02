/** Textos dos marcos (aba em Meus projetos e seção Projetos do painel do Conselheiro), em pt, en e es. */
import type { Locale } from '../hooks/useTranslation';
import type { MilestoneAction, MilestoneState } from '../utils/projectMilestones';

export interface MilestonesContent {
  intro: string;
  empty: string;
  loading: string;
  loadError: string;
  retry: string;
  criteria: string;
  owner: string;
  due: string;
  reward: string;
  rewardOpen: string;
  rewardPaid: string;
  achievedCount: string;
  leaderAccepted: string;
  leaderPending: string;
  councilAccepted: string;
  councilPending: string;
  states: Record<MilestoneState, string>;
  actions: Record<MilestoneAction, string>;
  overviewTitle: string;
  overviewIntro: string;
  awaitingCouncil: string;
  late: string;
  stalled: string;
  onTrack: string;
  withoutMilestone: string;
  noMilestone: string;
  leader: string;
  noProjects: string;
}

export const MILESTONES_CONTENT: Record<Locale, MilestonesContent> = {
  pt: {
    intro: 'O que o líder e o Conselho combinaram entregar, até quando e quanto vale.',
    empty: 'Este projeto ainda não tem marcos combinados com o Conselho.',
    loading: 'Carregando marcos…',
    loadError: 'Não foi possível carregar os marcos.',
    retry: 'Tentar de novo',
    criteria: 'Conta como atingido quando',
    owner: 'Responsável',
    due: 'Prazo',
    reward: 'Prêmio',
    rewardOpen: 'Prêmios em jogo',
    rewardPaid: 'Já recebido',
    achievedCount: 'Marcos atingidos',
    leaderAccepted: 'Líder aceitou',
    leaderPending: 'Falta o líder aceitar',
    councilAccepted: 'Conselho aceitou',
    councilPending: 'Falta o Conselho aceitar',
    states: { proposed: 'Em acordo', on_track: 'No prazo', stalled: 'Parado', late: 'Atrasado', in_review: 'Em conferência', achieved: 'Atingido' },
    actions: { accept: 'Aceitar marco', submit: 'Marcar como atingido', confirm: 'Confirmar e premiar' },
    overviewTitle: 'Projetos do reino',
    overviewIntro: 'O marco atual de cada projeto. Quem precisa de atenção vem primeiro.',
    awaitingCouncil: 'Esperam o Conselho',
    late: 'Atrasados',
    stalled: 'Parados',
    onTrack: 'No prazo',
    withoutMilestone: 'Projetos sem marco',
    noMilestone: 'Sem marco combinado',
    leader: 'Líder',
    noProjects: 'Nenhum projeto neste reino.',
  },
  en: {
    intro: 'What the leader and the Council agreed to deliver, by when, and what it is worth.',
    empty: 'This project has no milestones agreed with the Council yet.',
    loading: 'Loading milestones…',
    loadError: 'Could not load the milestones.',
    retry: 'Try again',
    criteria: 'Counts as achieved when',
    owner: 'Owner',
    due: 'Due',
    reward: 'Reward',
    rewardOpen: 'Rewards at stake',
    rewardPaid: 'Already received',
    achievedCount: 'Milestones achieved',
    leaderAccepted: 'Leader accepted',
    leaderPending: 'Waiting for the leader',
    councilAccepted: 'Council accepted',
    councilPending: 'Waiting for the Council',
    states: { proposed: 'Under agreement', on_track: 'On track', stalled: 'Stalled', late: 'Late', in_review: 'Under review', achieved: 'Achieved' },
    actions: { accept: 'Accept milestone', submit: 'Mark as achieved', confirm: 'Confirm and reward' },
    overviewTitle: 'Projects of the realm',
    overviewIntro: 'The current milestone of each project. Those needing attention come first.',
    awaitingCouncil: 'Waiting for the Council',
    late: 'Late',
    stalled: 'Stalled',
    onTrack: 'On track',
    withoutMilestone: 'Projects without one',
    noMilestone: 'No milestone agreed',
    leader: 'Leader',
    noProjects: 'No projects in this realm.',
  },
  es: {
    intro: 'Lo que el líder y el Consejo acordaron entregar, hasta cuándo y cuánto vale.',
    empty: 'Este proyecto aún no tiene hitos acordados con el Consejo.',
    loading: 'Cargando hitos…',
    loadError: 'No se pudieron cargar los hitos.',
    retry: 'Intentar de nuevo',
    criteria: 'Cuenta como alcanzado cuando',
    owner: 'Responsable',
    due: 'Plazo',
    reward: 'Premio',
    rewardOpen: 'Premios en juego',
    rewardPaid: 'Ya recibido',
    achievedCount: 'Hitos alcanzados',
    leaderAccepted: 'El líder aceptó',
    leaderPending: 'Falta que el líder acepte',
    councilAccepted: 'El Consejo aceptó',
    councilPending: 'Falta que el Consejo acepte',
    states: { proposed: 'En acuerdo', on_track: 'A tiempo', stalled: 'Parado', late: 'Atrasado', in_review: 'En revisión', achieved: 'Alcanzado' },
    actions: { accept: 'Aceptar hito', submit: 'Marcar como alcanzado', confirm: 'Confirmar y premiar' },
    overviewTitle: 'Proyectos del reino',
    overviewIntro: 'El hito actual de cada proyecto. Los que requieren atención van primero.',
    awaitingCouncil: 'Esperan al Consejo',
    late: 'Atrasados',
    stalled: 'Parados',
    onTrack: 'A tiempo',
    withoutMilestone: 'Proyectos sin hito',
    noMilestone: 'Sin hito acordado',
    leader: 'Líder',
    noProjects: 'Ningún proyecto en este reino.',
  },
};
