import { addDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { db } from './firebase';
import type { CommunityEvent, CommunityEventScope } from '../types/communityEvent';

interface CreateEventInput {
  type: string;
  name: string;
  scope: CommunityEventScope;
  countryCode?: string;
  polisId?: string;
  polisName?: string;
  startDate: string;
  endDate: string;
  createdByUid: string;
  createdByName: string;
}

/** Cria um evento da comunidade — Polis (Tribuno), Nacional (Conselheiro) ou Global (qualquer Rex, decisão explícita do dono do produto). */
export async function createCommunityEvent(input: CreateEventInput): Promise<string> {
  if (!input.name.trim()) throw new Error('Todo evento precisa de um nome.');
  if (!input.startDate || !input.endDate) throw new Error('Informe data de início e fim.');
  if (input.endDate < input.startDate) throw new Error('A data de fim não pode ser antes da data de início.');
  if (input.scope !== 'global' && !input.countryCode) throw new Error('Eventos nacionais e de Polis precisam de um país.');
  if (input.scope === 'polis' && !input.polisId) throw new Error('Eventos de Polis precisam de uma Polis.');

  const docRef = await addDoc(collection(db, 'community_events'), {
    type: input.type,
    name: input.name.trim(),
    scope: input.scope,
    ...(input.countryCode ? { countryCode: input.countryCode } : {}),
    ...(input.polisId ? { polisId: input.polisId } : {}),
    ...(input.polisName ? { polisName: input.polisName } : {}),
    startDate: input.startDate,
    endDate: input.endDate,
    createdByUid: input.createdByUid,
    createdByName: input.createdByName,
  });

  return docRef.id;
}

export async function listPolisEvents(polisId: string): Promise<CommunityEvent[]> {
  const snap = await getDocs(query(collection(db, 'community_events'), where('polisId', '==', polisId)));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CommunityEvent, 'id'>) })).sort((a, b) => b.startDate.localeCompare(a.startDate));
}

export async function listNationalEvents(countryCode: string): Promise<CommunityEvent[]> {
  const snap = await getDocs(query(collection(db, 'community_events'), where('scope', '==', 'national'), where('countryCode', '==', countryCode)));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CommunityEvent, 'id'>) })).sort((a, b) => b.startDate.localeCompare(a.startDate));
}

export async function listGlobalEvents(): Promise<CommunityEvent[]> {
  const snap = await getDocs(query(collection(db, 'community_events'), where('scope', '==', 'global')));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CommunityEvent, 'id'>) })).sort((a, b) => b.startDate.localeCompare(a.startDate));
}

/** Todos os eventos (qualquer escopo) — usado pelo overlay global pra decidir quais temas estão ativos agora. */
export async function listAllCommunityEvents(): Promise<CommunityEvent[]> {
  const snap = await getDocs(collection(db, 'community_events'));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CommunityEvent, 'id'>) }));
}
