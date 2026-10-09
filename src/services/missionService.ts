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

export const getMissions =
  listAvailableMissions;