/*
 * Contrato de `GET /api/gerente/painel` (TYTO.club-API, src/domain/gerente/views.ts). A API já
 * filtra pelo cargo: o site só mostra o que chegou, não decide acesso.
 */

export type ProjectState = 'ok' | 'atencao' | 'parado' | 'sem_tasks' | 'inativo';
export type AlertLevel = 'ok' | 'atencao' | 'alerta' | 'risco';

export type GerenteScope =
  | { kind: 'global' }
  | { kind: 'realm'; realm: string }
  | { kind: 'projects'; projectIds: string[] }
  | { kind: 'self' };

export interface GerenteLoadRow {
  uid: string;
  nome: string;
  open: number;
  overdue: number;
  nextDueAt: number | null;
}

export interface GerenteProjectCard {
  projectId: string;
  title: string;
  realm: string | null;
  status: string;
  acesso: 'completo' | 'resumo';
  health: {
    state: ProjectState;
    open?: number;
    overdue?: number;
    doneThisWeek?: number;
    nextDueAt?: number | null;
    lastMovementAt?: number | null;
    daysSinceMovement?: number | null;
  };
  carga?: GerenteLoadRow[];
  /** ID do ClickUp cadastrado no painel; ausente para quem só vê o resumo. */
  clickup?: GerenteClickUpRef | null;
  /** Admin, ou Conselheiro/Rex do reino do projeto (a API decide). */
  podeEditarClickup?: boolean;
  /** Como o painel recebe as tasks: `tudo = false` = só as de missão (escopo grande). `null` = sem conexão. */
  acompanhamento?: GerenteTracking | null;
  /** Só admin liga/desliga o acompanhamento de todas as tasks. */
  podeAcompanharTudo?: boolean;
}

export interface GerenteTracking {
  escopo: 'workspace' | 'space' | 'folder' | 'list';
  tudo: boolean;
}

export type ClickUpRefKind = 'workspace' | 'space' | 'folder' | 'list';

export interface GerenteClickUpRef {
  kind: ClickUpRefKind;
  id: string;
  updatedBy: string;
  updatedByName: string;
  updatedAt: number;
  /** Nome no ClickUp e os níveis acima, quando o ID veio da importação por link. */
  nome?: string;
  niveis?: ClickUpLevels;
}

export interface ClickUpLevels {
  workspaceId: string | null;
  spaceId: string | null;
  folderId: string | null;
  listId: string | null;
}

export type ImportPersonStatus = 'vinculado' | 'sugerido' | 'ambiguo' | 'em_uso' | 'sem_correspondencia';

/** Prévia de `POST /api/gerente/projetos/:id/clickup/importar` (nada foi gravado ainda). */
export interface ClickUpImportPreview {
  ref: { kind: ClickUpRefKind; id: string; nome: string; niveis: ClickUpLevels };
  conectado: boolean;
  avisos: string[];
  pessoas: Array<{
    clickupUserId: string;
    username: string | null;
    /** Mascarado pela API (`an•••@exemplo.com`). */
    email: string | null;
    status: ImportPersonStatus;
    uid: string | null;
    nome: string | null;
    motivo: 'email_clickup' | 'email_conta' | null;
  }>;
  membrosSemVinculo: Array<{ uid: string; nome: string }>;
}

export interface ClickUpImportLink {
  uid: string;
  clickupUserId: string;
}

export interface GerentePersonRow {
  uid: string;
  nome: string;
  realm: string | null;
  days: number;
  level: AlertLevel;
  projectIds: string[];
  openTasks: number;
  oldestTask: { name: string; url: string; dueAt: number | null };
}

export interface GerenteMission {
  missionId: string;
  title: string;
  rewardDracmas: number;
  rewardXp: number;
  url: string;
  createdAt: number;
}

export interface GerenteMyTask {
  taskId: string;
  name: string;
  url: string;
  projectId: string;
  projeto: string;
  dueAt: number | null;
  statusType: string;
  atrasada: boolean;
}

export interface GerenteUnlinked {
  projectId: string;
  title: string;
  items: Array<{ username: string | null; tasks: number; reason: string }>;
}

export interface GerentePanel {
  scope: GerenteScope;
  lastSyncAt: number | null;
  projetos: GerenteProjectCard[];
  pessoas: GerentePersonRow[];
  missoesAbandonadas: GerenteMission[];
  minhasTasks: GerenteMyTask[];
  semVinculo: GerenteUnlinked[];
}

/** `GET /api/gerente/projetos/:id/clickup/tasks`: tasks do escopo conectado, só leitura. */
export interface GerenteClickUpTask {
  id: string;
  name: string;
  url: string;
  status: string;
  concluida: boolean;
}

export interface GerenteClickUpTasks {
  conectado: boolean;
  escopo: { kind: ClickUpRefKind; id: string } | null;
  total: number;
  abertas: number;
  tasks: GerenteClickUpTask[];
}

/** Conta do ClickUp autorizada por OAuth (`GET /api/gerente/clickup/contas`, só admin). Nunca traz token. */
export interface ClickUpAuthorizedAccount {
  id: string;
  username: string | null;
  workspaces: Array<{ id: string; name: string }>;
  authorizedAt: number;
  authorizedByName: string | null;
}

export interface ClickUpAccountsOverview {
  /** O servidor tem o app OAuth do ClickUp configurado. */
  configurado: boolean;
  contas: ClickUpAuthorizedAccount[];
  workspaces: Array<{ id: string; name: string }>;
}
