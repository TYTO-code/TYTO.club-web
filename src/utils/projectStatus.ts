/** Status que o líder (ou admin) pode dar ao projeto; os mesmos rótulos que o site já grava em `project_stats.status`. */
export const PROJECT_STATUS_OPTIONS = ['Active', 'Development', 'Research', 'On Hold'] as const;

export type ProjectStatusOption = (typeof PROJECT_STATUS_OPTIONS)[number];

export function isProjectStatusOption(value: unknown): value is ProjectStatusOption {
  return typeof value === 'string' && (PROJECT_STATUS_OPTIONS as readonly string[]).includes(value);
}

/** Só líder ou admin mexe no status (mesma regra do `firestore.rules` para `project_stats`). */
export function canEditProjectStatus(isProjectLeader: boolean, isAdmin: boolean): boolean {
  return isProjectLeader || isAdmin;
}
