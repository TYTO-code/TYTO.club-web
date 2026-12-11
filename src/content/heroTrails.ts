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
  pendingHint: string;
  rejectedHint: (reason: string) => string;
  reviewTitle: string;
  reviewLead: string;
  reviewEmpty: string;
  approve: string;
  reject: string;
  rejectReason: string;
  rejectReasonRequired: string;
  openEvidence: string;
  memberTrailsTitle: string;
  memberTrailsEmpty: string;
  noRewardNote: string;
}

export const HERO_TRAILS_CONTENT: Record<HeroLang, HeroTrailsContent> = {
  pt: {
    title: 'Trilhas do herói',
    lead:
      'Escolha uma área e acompanhe sua jornada. Marque cada item de conhecimento que você já domina; quando a etapa estiver completa, envie um link que mostre o que você fez e um Conselheiro confirma.',
    reference: 'Referência',
    loading: 'Carregando trilhas…',
    loadError: 'Não foi possível carregar as trilhas.',
    stagesDone: (done, total) => `${done} de ${total} etapas confirmadas`,
    itemsDone: (percent) => `${percent}% dos itens marcados`,
    back: 'Todas as trilhas',
    status: {
      approved: 'Confirmada',
      pending: 'Aguardando confirmação',
      rejected: 'Recusada — ajuste e envie de novo',
      open: 'Em andamento',
      locked: 'Bloqueada',
    },
    evidenceLabel: 'Link de evidência',
    evidencePlaceholder: 'https://github.com/voce/projeto',
    evidenceInvalid: 'Use um link https:// (repositório, PR, site publicado, artigo…).',
    noteLabel: 'Observação (opcional)',
    submit: 'Enviar etapa para confirmação',
    submitHint: 'Marque todos os itens da etapa para enviar.',
    pendingHint: 'Etapa enviada. Você recebe um aviso quando um Conselheiro decidir.',
    rejectedHint: (reason) => `Motivo da recusa: ${reason}`,
    reviewTitle: 'Confirmar etapas',
    reviewLead: 'Etapas enviadas por membros. Abra a evidência antes de decidir; você não vê as suas.',
    reviewEmpty: 'Nenhuma etapa aguardando confirmação.',
    approve: 'Confirmar',
    reject: 'Recusar',
    rejectReason: 'Motivo da recusa',
    rejectReasonRequired: 'Explique o motivo da recusa.',
    openEvidence: 'Abrir evidência',
    memberTrailsTitle: 'Trilhas do herói',
    memberTrailsEmpty: 'Nenhuma etapa confirmada ainda.',
    noRewardNote: 'As trilhas são reconhecimento: não dão XP nem Dracmas.',
  },
  en: {
    title: 'Hero paths',
    lead:
      'Pick a field and follow your journey. Check each knowledge item you already master; when a stage is complete, send a link showing what you did and a Council member confirms it.',
    reference: 'Reference',
    loading: 'Loading paths…',
    loadError: 'Could not load the paths.',
    stagesDone: (done, total) => `${done} of ${total} stages confirmed`,
    itemsDone: (percent) => `${percent}% of items checked`,
    back: 'All paths',
    status: {
      approved: 'Confirmed',
      pending: 'Awaiting confirmation',
      rejected: 'Rejected — adjust and send again',
      open: 'In progress',
      locked: 'Locked',
    },
    evidenceLabel: 'Evidence link',
    evidencePlaceholder: 'https://github.com/you/project',
    evidenceInvalid: 'Use an https:// link (repository, PR, live site, article…).',
    noteLabel: 'Note (optional)',
    submit: 'Send stage for confirmation',
    submitHint: 'Check every item in the stage to send it.',
    pendingHint: 'Stage sent. You will be notified when a Council member decides.',
    rejectedHint: (reason) => `Rejection reason: ${reason}`,
    reviewTitle: 'Confirm stages',
    reviewLead: 'Stages sent by members. Open the evidence before deciding; you never see your own.',
    reviewEmpty: 'No stages awaiting confirmation.',
    approve: 'Confirm',
    reject: 'Reject',
    rejectReason: 'Rejection reason',
    rejectReasonRequired: 'Explain why you are rejecting it.',
    openEvidence: 'Open evidence',
    memberTrailsTitle: 'Hero paths',
    memberTrailsEmpty: 'No confirmed stages yet.',
    noRewardNote: 'Paths are recognition only: they give no XP or Dracmas.',
  },
  es: {
    title: 'Rutas del héroe',
    lead:
      'Elige un área y sigue tu recorrido. Marca cada elemento de conocimiento que ya dominas; cuando la etapa esté completa, envía un enlace que muestre lo que hiciste y un Consejero la confirma.',
    reference: 'Referencia',
    loading: 'Cargando rutas…',
    loadError: 'No se pudieron cargar las rutas.',
    stagesDone: (done, total) => `${done} de ${total} etapas confirmadas`,
    itemsDone: (percent) => `${percent}% de los elementos marcados`,
    back: 'Todas las rutas',
    status: {
      approved: 'Confirmada',
      pending: 'Esperando confirmación',
      rejected: 'Rechazada — ajusta y envía de nuevo',
      open: 'En curso',
      locked: 'Bloqueada',
    },
    evidenceLabel: 'Enlace de evidencia',
    evidencePlaceholder: 'https://github.com/tu/proyecto',
    evidenceInvalid: 'Usa un enlace https:// (repositorio, PR, sitio publicado, artículo…).',
    noteLabel: 'Observación (opcional)',
    submit: 'Enviar etapa para confirmación',
    submitHint: 'Marca todos los elementos de la etapa para enviarla.',
    pendingHint: 'Etapa enviada. Recibirás un aviso cuando un Consejero decida.',
    rejectedHint: (reason) => `Motivo del rechazo: ${reason}`,
    reviewTitle: 'Confirmar etapas',
    reviewLead: 'Etapas enviadas por miembros. Abre la evidencia antes de decidir; nunca ves las tuyas.',
    reviewEmpty: 'Ninguna etapa esperando confirmación.',
    approve: 'Confirmar',
    reject: 'Rechazar',
    rejectReason: 'Motivo del rechazo',
    rejectReasonRequired: 'Explica el motivo del rechazo.',
    openEvidence: 'Abrir evidencia',
    memberTrailsTitle: 'Rutas del héroe',
    memberTrailsEmpty: 'Todavía no hay etapas confirmadas.',
    noRewardNote: 'Las rutas son reconocimiento: no dan XP ni Dracmas.',
  },
};
