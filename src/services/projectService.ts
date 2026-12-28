import { doc, getDoc, setDoc } from "firebase/firestore";

import { auth, db } from "./firebase";

import { API_URL } from "./api";

export interface ProjectFinancials {
  mrr?: number;
  arr?: number;
  growth?: number;
  burnRate?: number;
  runwayMonths?: number;
}

export interface ProjectProductMetrics {
  dau?: number;
  mau?: number;
  retentionRate?: number;
  churnRate?: number;
}

export interface ProjectStatsWithId {
  id: string;
  title: string;
  description?: string;
  status: string;
  projectType: string;
  leader: string;
  clickupWorkspaceId?: string;
  /** Logo (link https) da bandeira do projeto no Domus. */
  logoUrl?: string;
  clickupListId?: string;
  techStack?: string[];
  members?: Record<string, string>;

  // Business metrics used by the IPT (Índice de Progresso do Projeto) ranking
  cac?: number; // Customer Acquisition Cost
  ltv?: number; // Customer Lifetime Value
  roi?: number; // Return on Investment (%)

  // Dashboard metrics & histories
  financials?: ProjectFinancials;
  productMetrics?: ProjectProductMetrics;
  financialsHistory?: Record<string, unknown>[];
  productMetricsHistory?: Record<string, unknown>[];
  kanbanTasks?: unknown[];
  alerts?: unknown[];
  courses?: unknown[];
  clients?: unknown[];

  // Health & team metrics
  healthScore?: number;
  teamSize?: number;
  devsCount?: number;
  deliveryHealth?: number;
  criticalBugsOpen?: number;
}

export type ProjectMemberRole =
  | "leader"
  | "partner"
  | "contributor"
  | "seller";

export type ProjectMemberStatus =
  | "optimal"
  | "attention"
  | "warning";

export type ProjectType =
  | "Startup"
  | "Enterprise"
  | "Internal Tool"
  | "Research";

export interface CreateProjectInput {
  title: string;
  projectType: ProjectType;
  description?: string;
  clickupListId?: string;

  leaderId: string;

  members: Record<string, ProjectMemberRole>;
}

export interface UpdateProjectInput {
  title?: string;
  description?: string;
  clickupWorkspaceId?: string;
  clickupListId?: string;
  status?: string;
  projectType?: string;
  techStack?: string[];
}

export interface CreatedProject {
  id: string;
  title: string;
}

const PROJECTS_API = `${API_URL}/api/projects`;

export interface ProjectTeamMember {
  uid: string;
  name: string;
  role: ProjectMemberRole;

  tier: string;
  dracmas: number;
  xp: number;
  level: number;

  projectId: string;
  project: string;

  engagement: number;
  status: ProjectMemberStatus;
}

interface ProjectMembersResponse {
  teamMembers: ProjectTeamMember[];
}

interface ProjectsResponse {
  projects: ProjectStatsWithId[];
}

// CORREÇÃO APLICADA AQUI: Aguarda o Firebase Auth inicializar
async function getAuthToken(): Promise<string> {
  let currentUser = auth.currentUser;

  if (!currentUser) {
    currentUser = await new Promise((resolve) => {
      const unsubscribe = auth.onAuthStateChanged((userState) => {
        unsubscribe(); 
        resolve(userState);
      });
    });
  }

  if (!currentUser) {
    throw new Error("Usuário não autenticado.");
  }

  return currentUser.getIdToken();
}

async function parseApiError(response: Response): Promise<string> {
  try {
    const data = await response.json();

    if (typeof data?.message === "string") {
      return data.message;
    }

    if (typeof data?.error === "string") {
      return data.error;
    }
  } catch {
    // A resposta pode não possuir JSON.
  }

  return `Erro ${response.status}: ${response.statusText}`;
}

export async function getProjects(): Promise<ProjectStatsWithId[]> {
  const token = await getAuthToken();

  const response = await fetch(PROJECTS_API, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    const message = await parseApiError(response);
    throw new Error(message);
  }

  const data = (await response.json()) as ProjectsResponse;

  return data.projects;
}

export async function getProjectMembers(
  projectId: string
): Promise<ProjectTeamMember[]> {
  const normalizedProjectId = projectId.trim();

  if (!normalizedProjectId) {
    return [];
  }

  const token = await getAuthToken();

  const response = await fetch(
    `${PROJECTS_API}/${encodeURIComponent(normalizedProjectId)}/members`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    }
  );

  if (!response.ok) {
    const message = await parseApiError(response);
    throw new Error(message);
  }

  const data = (await response.json()) as ProjectMembersResponse;

  return data.teamMembers;
}

export async function createProject(
  input: CreateProjectInput
): Promise<CreatedProject> {
  const token = await getAuthToken();

  const response = await fetch(PROJECTS_API, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const message = await parseApiError(response);
    throw new Error(message);
  }

  const data = (await response.json()) as {
    project: CreatedProject;
  };

  return data.project;
}

// Provisório: grava direto no Firestore (`project_stats/{id}`) em vez de `PATCH
// /api/projects/:id` no backend externo — essa rota não está implementada lá ainda (responde
// "Route not found."). As regras do Firestore já autorizam o líder do projeto (ou admin) a
// escrever neste documento (`firestore.rules` match /project_stats/{statsId}), mesmo padrão já
// usado por `saveMetrics` em `components/project-room/ProjectManagePanel.tsx` — não abre nenhuma permissão nova.
// Reverter pro REST assim que a rota existir no backend.
export async function updateProject(
  projectId: string,
  input: UpdateProjectInput
): Promise<ProjectStatsWithId> {
  const normalizedProjectId = projectId.trim();

  if (!normalizedProjectId) {
    throw new Error("ID do projeto inválido.");
  }

  if (!auth.currentUser) {
    throw new Error("Usuário não autenticado.");
  }

  const projectRef = doc(db, "project_stats", normalizedProjectId);
  await setDoc(projectRef, input, { merge: true });

  const snap = await getDoc(projectRef);
  if (!snap.exists()) {
    throw new Error("Projeto não encontrado.");
  }

  return { id: snap.id, ...(snap.data() as Omit<ProjectStatsWithId, "id">) };
}