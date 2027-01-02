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
  flow: string;
  propose: string;
  proposeTitle: string;
  name: string;
  namePlaceholder: string;
  criteriaPlaceholder: string;
  rewardHint: string;
  send: string;
  back: string;
  reason: string;
  reasonPlaceholder: string;
  confirmTitles: Record<'veto' | 'return' | 'cancel', string>;
  sent: string;
  rexTitle: string;
  rexIntro: string;
  rexEmpty: string;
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
    states: { proposed: 'Em acordo', awaiting_rex: 'Espera o Rex', on_track: 'No prazo', stalled: 'Parado', late: 'Atrasado', in_review: 'Em conferência', achieved: 'Atingido' },
    actions: { accept: 'Aceitar marco', submit: 'Marcar como atingido', confirm: 'Confirmar e premiar', approve: 'Aprovar', veto: 'Vetar', return: 'Devolver', cancel: 'Cancelar marco' },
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
    flow: 'O líder e um Conselheiro aceitam, o prêmio fica reservado no Pote Régio e o Rex aprova. Atingido o marco, um Conselheiro confere e o líder técnico recebe.',
    propose: 'Propor marco',
    proposeTitle: 'Novo marco',
    name: 'Nome do marco',
    namePlaceholder: 'Versão beta no ar',
    criteriaPlaceholder: 'O que precisa estar pronto, de um jeito que dê para conferir',
    rewardHint: 'Sai do Pote Régio do reino',
    send: 'Enviar proposta',
    back: 'Voltar',
    reason: 'Motivo',
    reasonPlaceholder: 'Explique em uma ou duas frases',
    confirmTitles: { veto: 'Vetar este marco?', return: 'Devolver ao líder?', cancel: 'Cancelar este marco?' },
    sent: 'Proposta enviada.',
    rexTitle: 'Marcos de projetos',
    rexIntro: 'Acordos entre líder e Conselho que esperam a decisão do Rex. O prêmio já está reservado no Pote.',
    rexEmpty: 'Nenhum marco espera a sua decisão.',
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
    states: { proposed: 'Under agreement', awaiting_rex: 'Waiting for the Rex', on_track: 'On track', stalled: 'Stalled', late: 'Late', in_review: 'Under review', achieved: 'Achieved' },
    actions: { accept: 'Accept milestone', submit: 'Mark as achieved', confirm: 'Confirm and reward', approve: 'Approve', veto: 'Veto', return: 'Send back', cancel: 'Cancel milestone' },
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
    flow: 'The leader and a Councilor accept, the reward is held in the Royal Pot and the Rex approves. Once achieved, a Councilor checks it and the technical leader is paid.',
    propose: 'Propose milestone',
    proposeTitle: 'New milestone',
    name: 'Milestone name',
    namePlaceholder: 'Beta version live',
    criteriaPlaceholder: 'What must be ready, in a way that can be checked',
    rewardHint: 'Paid from the Royal Pot of the realm',
    send: 'Send proposal',
    back: 'Back',
    reason: 'Reason',
    reasonPlaceholder: 'Explain in one or two sentences',
    confirmTitles: { veto: 'Veto this milestone?', return: 'Send it back to the leader?', cancel: 'Cancel this milestone?' },
    sent: 'Proposal sent.',
    rexTitle: 'Project milestones',
    rexIntro: 'Agreements between leader and Council waiting for the Rex. The reward is already held in the Pot.',
    rexEmpty: 'No milestone is waiting for your decision.',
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
    states: { proposed: 'En acuerdo', awaiting_rex: 'Espera al Rex', on_track: 'A tiempo', stalled: 'Parado', late: 'Atrasado', in_review: 'En revisión', achieved: 'Alcanzado' },
    actions: { accept: 'Aceptar hito', submit: 'Marcar como alcanzado', confirm: 'Confirmar y premiar', approve: 'Aprobar', veto: 'Vetar', return: 'Devolver', cancel: 'Cancelar hito' },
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
    flow: 'El líder y un Consejero aceptan, el premio queda reservado en el Pote Regio y el Rex aprueba. Alcanzado el hito, un Consejero lo revisa y el líder técnico recibe.',
    propose: 'Proponer hito',
    proposeTitle: 'Nuevo hito',
    name: 'Nombre del hito',
    namePlaceholder: 'Versión beta en línea',
    criteriaPlaceholder: 'Qué debe estar listo, de forma que se pueda comprobar',
    rewardHint: 'Sale del Pote Regio del reino',
    send: 'Enviar propuesta',
    back: 'Volver',
    reason: 'Motivo',
    reasonPlaceholder: 'Explica en una o dos frases',
    confirmTitles: { veto: '¿Vetar este hito?', return: '¿Devolver al líder?', cancel: '¿Cancelar este hito?' },
    sent: 'Propuesta enviada.',
    rexTitle: 'Hitos de proyectos',
    rexIntro: 'Acuerdos entre líder y Consejo que esperan la decisión del Rex. El premio ya está reservado en el Pote.',
    rexEmpty: 'Ningún hito espera tu decisión.',
  },
};
