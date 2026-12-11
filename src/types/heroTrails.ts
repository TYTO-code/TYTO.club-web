/**
 * Trilhas do herói (`/api/hero-trails` da TYTO.club-API). O catálogo, com os textos em pt/en/es, vem
 * da API — o site só mostra. Espelha `src/domain/heroTrails.ts` da API.
 */
export type HeroLang = 'pt' | 'en' | 'es';
export type I18nText = Record<HeroLang, string>;

/** Id da etapa (12 por trilha, ver `HERO_STAGE_IDS` da API). */
export type HeroStageId = string;
export type HeroStageStatus = 'approved' | 'open';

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

export interface HeroSkillBranch {
  id: string;
  title: I18nText;
}

export interface HeroSkill {
  id: string;
  branch: string;
  /** Pré-requisito sugerido no mesmo ramo (null = nasce do centro do ramo). Não bloqueia. */
  parent: string | null;
  name: I18nText;
}

export interface HeroTrail {
  id: string;
  title: I18nText;
  description: I18nText;
  references: Array<{ label: string; url: string }>;
  stages: HeroStage[];
  /** Árvore de habilidades; vazia nas trilhas ainda sem catálogo. */
  skillBranches?: HeroSkillBranch[];
  skills?: HeroSkill[];
}

export interface HeroTrailProgress {
  trailId: string;
  approvedStages: number;
  totalStages: number;
  openStageId: HeroStageId | null;
  checked: string[];
  /** Habilidades marcadas na árvore (ausente em API antiga). */
  skills?: string[];
  stages: Array<{
    stageId: HeroStageId;
    status: HeroStageStatus;
    evidenceUrl: string | null;
    note: string | null;
  }>;
}

export interface HeroTrailsMine {
  trails: HeroTrail[];
  progress: HeroTrailProgress[];
}

export interface HeroTrailPublic {
  trailId: string;
  title: I18nText;
  approvedStages: number;
  totalStages: number;
  stageId: HeroStageId | null;
}
