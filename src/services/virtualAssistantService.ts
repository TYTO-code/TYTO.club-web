import {
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import type {
  AssistantScope,
  VirtualAssistantDraft,
  VirtualAssistantProfile,
} from '../types/virtualAssistant';

const assistantDocRef = (uid: string) => doc(db, 'virtual_assistants', uid);

function randomId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function subscribeToAssistant(
  uid: string,
  onData: (profile: VirtualAssistantProfile | null) => void
): () => void {
  return onSnapshot(assistantDocRef(uid), (snapshot) => {
    onData(snapshot.exists() ? (snapshot.data() as VirtualAssistantProfile) : null);
  });
}

export async function getAssistant(uid: string): Promise<VirtualAssistantProfile | null> {
  const snapshot = await getDoc(assistantDocRef(uid));
  return snapshot.exists() ? (snapshot.data() as VirtualAssistantProfile) : null;
}

export async function upsertAssistantProfile(uid: string, fields: VirtualAssistantDraft): Promise<void> {
  const ref = assistantDocRef(uid);
  const existing = await getDoc(ref);

  const base = existing.exists()
    ? {}
    : { ownerUid: uid, status: 'disconnected' as const, scopes: [] as AssistantScope[], createdAt: serverTimestamp() };

  await setDoc(
    ref,
    { ...base, ...fields, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function updateAssistantScopes(uid: string, scopes: AssistantScope[]): Promise<void> {
  await setDoc(assistantDocRef(uid), { scopes, updatedAt: serverTimestamp() }, { merge: true });
}

/**
 * Única função que emite `apiKeyId` pela primeira vez — chave client-side
 * (placeholder), já que este repositório não tem o backend que a validaria
 * de verdade (ver `VIRTUAL_ASSISTANT_API.md`).
 */
export async function generateApiKey(uid: string): Promise<{ apiKeyId: string; apiKeyLastFour: string }> {
  const apiKeyId = `tyto_asst_${randomId()}`;
  const apiKeyLastFour = apiKeyId.slice(-4);

  await setDoc(
    assistantDocRef(uid),
    {
      apiKeyId,
      apiKeyLastFour,
      apiKeyGeneratedAt: serverTimestamp(),
      status: 'pending',
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  return { apiKeyId, apiKeyLastFour };
}

export async function regenerateApiKey(uid: string): Promise<{ apiKeyId: string; apiKeyLastFour: string }> {
  const apiKeyId = `tyto_asst_${randomId()}`;
  const apiKeyLastFour = apiKeyId.slice(-4);

  await setDoc(
    assistantDocRef(uid),
    {
      apiKeyId,
      apiKeyLastFour,
      apiKeyRotatedAt: serverTimestamp(),
      status: 'pending',
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  return { apiKeyId, apiKeyLastFour };
}

export async function disconnectAssistant(uid: string): Promise<void> {
  await setDoc(assistantDocRef(uid), { status: 'disconnected', updatedAt: serverTimestamp() }, { merge: true });
}

export async function deleteAssistant(uid: string): Promise<void> {
  await deleteDoc(assistantDocRef(uid));
}
