import type { HeroLang, HeroStageStatus, HeroTrail, HeroTrailProgress, I18nText } from '../types/heroTrails';

/** Texto do catálogo no idioma da tela; cai para o português se faltar. */
export function textOf(text: I18nText | undefined, lang: HeroLang): string {
  if (!text) return '';
  return text[lang] || text.pt || '';
}

export function totalTasks(trail: HeroTrail): number {
  return trail.stages.reduce((sum, stage) => sum + stage.tasks.length, 0);
}

/** % de itens marcados na trilha (itens de etapas concluídas ficam sempre marcados). */
export function trailPercent(trail: HeroTrail, progress: HeroTrailProgress | undefined): number {
  const total = totalTasks(trail);
  if (!progress || total === 0) return 0;
  const ids = new Set(trail.stages.flatMap((s) => s.tasks.map((t) => t.id)));
  const done = progress.checked.filter((id) => ids.has(id)).length;
  return Math.min(100, Math.round((done / total) * 100));
}

/** Nenhuma etapa é bloqueada: sem registro, está aberta. */
export function stageStatus(progress: HeroTrailProgress | undefined, stageId: string): HeroStageStatus {
  return progress?.stages.find((s) => s.stageId === stageId)?.status === 'approved' ? 'approved' : 'open';
}

/** Primeira etapa ainda não concluída (a sugestão do que fazer a seguir); undefined = trilha concluída. */
export function nextStage(trail: HeroTrail, progress: HeroTrailProgress | undefined) {
  return trail.stages.find((s) => stageStatus(progress, s.id) !== 'approved');
}

/** A etapa aberta pode ser concluída quando todos os itens dela estão marcados. */
export function canCompleteStage(trail: HeroTrail, progress: HeroTrailProgress | undefined, stageId: string): boolean {
  const stage = trail.stages.find((s) => s.id === stageId);
  if (!stage) return false;
  if (stageStatus(progress, stageId) !== 'open') return false;
  const checked = new Set(progress?.checked ?? []);
  return stage.tasks.every((t) => checked.has(t.id));
}

/** Link de evidência (opcional) aceito pela API: https com domínio, sem usuário/senha, até 500 caracteres. */
export function isEvidenceUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 500) return false;
  try {
    const url = new URL(trimmed);
    return url.protocol === 'https:' && url.hostname.includes('.') && !url.username && !url.password;
  } catch {
    return false;
  }
}

/** Só abre link https vindo da API. */
export function safeHttpsUrl(value: string | null | undefined): string | null {
  return value && isEvidenceUrl(value) ? value.trim() : null;
}
