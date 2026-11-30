import type { ClickUpImportLink, ClickUpImportPreview } from '../types/gerente';

/*
 * Escolhas da importação por link no `/gerente` (lógica pura; quem decide e confere é a
 * TYTO.club-API). Sugestão por e-mail já vem marcada; quem não casou pode receber um membro
 * escolhido à mão. Nada é gravado sem o clique em "Aplicar".
 */

export interface ImportChoices {
  /** clickupUserId → uid escolhido (sugestão aceita ou escolha manual). */
  [clickupUserId: string]: string;
}

/** Estado inicial: todas as sugestões marcadas. */
export function initialChoices(preview: ClickUpImportPreview): ImportChoices {
  const out: ImportChoices = {};
  for (const p of preview.pessoas) if (p.status === 'sugerido' && p.uid) out[p.clickupUserId] = p.uid;
  return out;
}

/** Pessoas em que dá para escolher um membro: sugestão ou sem correspondência. */
export function isChoosable(status: ClickUpImportPreview['pessoas'][number]['status']): boolean {
  return status === 'sugerido' || status === 'sem_correspondencia';
}

/** Membros oferecidos para uma pessoa: os sem vínculo que ainda não foram escolhidos para outra. */
export function availableMembers(
  preview: ClickUpImportPreview,
  choices: ImportChoices,
  clickupUserId: string
): Array<{ uid: string; nome: string }> {
  const taken = new Set(Object.entries(choices).filter(([id]) => id !== clickupUserId).map(([, uid]) => uid));
  return preview.membrosSemVinculo.filter((m) => !taken.has(m.uid));
}

/** O que vai para a API: só pessoas escolhíveis, cada membro uma vez. */
export function toLinks(preview: ClickUpImportPreview, choices: ImportChoices): ClickUpImportLink[] {
  const choosable = new Set(preview.pessoas.filter((p) => isChoosable(p.status)).map((p) => p.clickupUserId));
  const allowed = new Set(preview.membrosSemVinculo.map((m) => m.uid));
  const seen = new Set<string>();
  const links: ClickUpImportLink[] = [];
  for (const [clickupUserId, uid] of Object.entries(choices)) {
    if (!uid || !choosable.has(clickupUserId) || !allowed.has(uid) || seen.has(uid)) continue;
    seen.add(uid);
    links.push({ uid, clickupUserId });
  }
  return links;
}

/** Contagens para o resumo da prévia. */
export function importSummary(preview: ClickUpImportPreview) {
  const count = (s: string) => preview.pessoas.filter((p) => p.status === s).length;
  return {
    sugeridos: count('sugerido'),
    vinculados: count('vinculado'),
    semPar: count('sem_correspondencia') + count('ambiguo'),
    emUso: count('em_uso'),
  };
}
