import { auth } from './firebase';
import { API_URL } from './api';
import type { Mission } from '../types/mission';


export type { Mission };

const MISSIONS_API =
  `${API_URL}/api/missions`;

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export type MissionScope =
  | 'public'
  | 'project';

export interface CreateMissionInput {
  title: string;
  description: string;
  category: string;
  subcategory?: string;
  minTier: string;
  rewardXp: number;
  rewardDracmas: number;
  scope: MissionScope;
  projectId?: string;
  targetCountry?: string;
  targetCountries?: string[];
  /**
   * Missão da comunidade (docs/XP.md Art. 3º §2º-B): Tier 1–5. A API ignora o `rewardXp` e usa a
   * tabela; só aceita de Conselheiro, Rex ou admin.
   */
  communityTier?: number;
}

export interface CreateMissionResult {
  missionId: string;
  rewardDracmas: number;
  remainingBalance: number;
}

export interface UserMissionContract {
  id: string;
  userId: string;
  missionId: string;
  title: string;
  category: string;
  rewardXp: number;
  rewardDracmas: number;
  status: 'active';
  acceptedAt?: unknown;
  /** Missão da comunidade: conclusão enviada (aguarda confirmação) ou recusada (com motivo). */
  reviewStatus?: 'pending' | 'rejected';
  reviewNote?: string;
}

export type UserMission =
  UserMissionContract;

export interface AcceptMissionResult {
  contractId: string;
  missionId: string;
}

export interface CompleteContractResult {
  missionId: string;
  contractId: string;
  rewardXp: number;
  rewardDracmas: number;
  newXp: number;
  newBalance: number;
  newTier: string;
  newLevel: number;
  leveledUp: boolean;
  /** Missão da comunidade: nada foi pago ainda; um Conselheiro ou o Rex precisa confirmar. */
  pendingReview?: boolean;
}

export interface CommunityReviewItem {
  contractId: string;
  missionId: string;
  missionTitle: string;
  communityTier: number;
  rewardXp: number;
  rewardDracmas: number;
  completerUid: string;
  completerName: string;
  creatorUid: string | null;
  requestedAt: string | null;
}

async function authenticatedRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  if (typeof auth.authStateReady === "function") {
    await auth.authStateReady();
  }

  const currentUser =
    auth.currentUser;

  if (!currentUser) {
    throw new Error(
      'Você precisa estar autenticado.'
    );
  }

  const token =
    await currentUser.getIdToken();

  const response = await fetch(
    `${MISSIONS_API}${path}`,
    {
      ...options,
      headers: {
        Accept: 'application/json',
        Authorization:
          `Bearer ${token}`,
        ...(options.body
          ? {
              'Content-Type':
                'application/json',
            }
          : {}),
        ...options.headers,
      },
    }
  );

  let body: ApiResponse<T>;

  try {
    body =
      await response.json() as
        ApiResponse<T>;
  } catch {
    throw new Error(
      `A API retornou uma resposta inválida. HTTP ${response.status}.`
    );
  }

  if (
    !response.ok ||
    !body.success ||
    body.data === undefined
  ) {
    throw new Error(
      body.message ??
      `Erro HTTP ${response.status}.`
    );
  }

  return body.data;
}

export function listAvailableMissions():
  Promise<Mission[]> {
  return authenticatedRequest<Mission[]>(
    ''
  );
}

export function createMissionWithRewardPool(
  input: CreateMissionInput
): Promise<CreateMissionResult> {
  return authenticatedRequest<CreateMissionResult>(
    '',
    {
      method: 'POST',
      body: JSON.stringify(input),
    }
  );
}

export interface EditMissionInput {
  title?: string;
  description?: string;
  category?: string;
  minTier?: string;
  rewardXp?: number;
  targetCountries?: string[];
}

/** Só o criador, no máximo 2 vezes, e só com a missão aberta. O pote em Dracmas não muda. */
export function editMission(
  missionId: string,
  input: EditMissionInput
): Promise<{ editCount: number; editsRemaining: number }> {
  return authenticatedRequest<{ editCount: number; editsRemaining: number }>(
    `/${encodeURIComponent(missionId)}`,
    { method: 'PATCH', body: JSON.stringify(input) }
  );
}

export function listMyContracts():
  Promise<UserMissionContract[]> {
  return authenticatedRequest<
    UserMissionContract[]
  >('/contracts/me');
}

export function acceptMission(
  missionId: string
): Promise<AcceptMissionResult> {
  return authenticatedRequest<
    AcceptMissionResult
  >(
    `/${encodeURIComponent(
      missionId
    )}/accept`,
    {
      method: 'POST',
    }
  );
}

export function completeContract(
  contractId: string
): Promise<CompleteContractResult> {
  return authenticatedRequest<
    CompleteContractResult
  >(
    `/contracts/${encodeURIComponent(
      contractId
    )}/complete`,
    {
      method: 'POST',
    }
  );
}

/** Conclusões de missão da comunidade aguardando confirmação (Conselheiro, Rex ou admin). */
export function listCommunityReviews(): Promise<CommunityReviewItem[]> {
  return authenticatedRequest<CommunityReviewItem[]>('/community/reviews');
}

/** Confirma a conclusão e paga quem concluiu. Nunca a própria (a API recusa). */
export function approveCommunityContract(contractId: string): Promise<CompleteContractResult> {
  return authenticatedRequest<CompleteContractResult>(
    `/contracts/${encodeURIComponent(contractId)}/approve`,
    { method: 'POST' }
  );
}

/** Recusa a conclusão com motivo; o membro pode corrigir e reenviar. */
export function rejectCommunityContract(contractId: string, reason: string): Promise<{ contractId: string }> {
  return authenticatedRequest<{ contractId: string }>(
    `/contracts/${encodeURIComponent(contractId)}/reject`,
    { method: 'POST', body: JSON.stringify({ reason }) }
  );
}

export const getMissions =
  listAvailableMissions;