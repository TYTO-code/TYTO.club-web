export type AssistantStatus = 'disconnected' | 'pending' | 'connected' | 'error';

export type AssistantScope =
  | 'profile:read'
  | 'missions:read'
  | 'economy:read'
  | 'notifications:read';

export const ASSISTANT_SCOPES: AssistantScope[] = [
  'profile:read',
  'missions:read',
  'economy:read',
  'notifications:read',
];

/**
 * `apiKeyId`/`apiKeyLastFour` são gerados no cliente (ver
 * `virtualAssistantService.ts`) como placeholder — este repositório não
 * contém o backend REST que validaria essa chave de verdade (ver
 * `VIRTUAL_ASSISTANT_API.md`).
 */
export interface VirtualAssistantProfile {
  ownerUid: string;
  name: string;
  imageUrl?: string;
  provider?: string;
  description?: string;
  status: AssistantStatus;
  scopes: AssistantScope[];
  apiKeyId?: string;
  apiKeyLastFour?: string;
  apiKeyGeneratedAt?: unknown;
  apiKeyRotatedAt?: unknown;
  webhookUrl?: string;
  lastConnectedAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type VirtualAssistantDraft = Pick<
  VirtualAssistantProfile,
  'name' | 'imageUrl' | 'provider' | 'description' | 'webhookUrl'
>;
