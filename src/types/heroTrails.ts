/**
 * Trilhas do herói (`/api/hero-trails` da TYTO.club-API). O catálogo, com os textos em pt/en/es, vem
 * da API — o site só mostra. Espelha `src/domain/heroTrails.ts` da API.
 */
export type HeroLang = 'pt' | 'en' | 'es';
export type I18nText = Record<HeroLang, string>;

export type HeroStageId = 'chamado' | 'travessia' | 'provacao' | 'conquista' | 'mestre';
export type HeroStageStatus = 'approved' | 'pending' | 'rejected' | 'open' | 'locked';

export interface HeroTask {
  id: string;
  text: I18nText;
}

export interface HeroStage {
  id: HeroStageId;
  title: I18nText;
  description: I18nText;
  tasks: HeroTask[];
}

export interface HeroTrail {
  id: string;
  title: I18nText;
  description: I18nText;
  references: Array<{ label: string; url: string }>;
  stages: HeroStage[];
}

export interface HeroTrailProgress {
  trailId: string;
  approvedStages: number;
  totalStages: number;
  openStageId: HeroStageId | null;
  checked: string[];
  stages: Array<{
    stageId: HeroStageId;
    status: HeroStageStatus;
    evidenceUrl: string | null;
    note: string | null;
    reviewNote: string | null;
  }>;
}

export interface HeroTrailsMine {
  trails: HeroTrail[];
  progress: HeroTrailProgress[];
  canReview: boolean;
}

export interface HeroTrailPublic {
  trailId: string;
  title: I18nText;
  approvedStages: number;
  totalStages: number;
  stageId: HeroStageId | null;
}

export interface HeroReviewItem {
  memberUid: string;
  memberName: string;
  trailId: string;
  stageId: HeroStageId;
  evidenceUrl: string;
  note: string | null;
  submittedAt: string | null;
}
