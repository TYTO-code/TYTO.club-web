import { addDoc, collection, getDocs, query, serverTimestamp, where } from 'firebase/firestore';
import { db } from './firebase';
import type { PolisConflict } from '../types/polisConflict';

interface RecordConflictInput {
  countryCode: string;
  polisAId: string;
  polisAName: string;
  polisBId: string;
  polisBName: string;
  summary: string;
  resolution: string;
  resolvedByUid: string;
  resolvedByName: string;
}

/** O Conselho resolve conflitos entre Polis do mesmo reino (`docs/ADMINISTRACAO_REINO.md` Art. 4º §3º) — registro direto, sem votação própria (o julgamento já é do Conselho como corpo). */
export async function recordPolisConflict(input: RecordConflictInput): Promise<string> {
  if (!input.summary.trim() || !input.resolution.trim()) throw new Error('Resumo e resolução são obrigatórios.');

  const docRef = await addDoc(collection(db, 'reino_polis_conflicts'), {
    countryCode: input.countryCode,
    polisAId: input.polisAId,
    polisAName: input.polisAName,
    polisBId: input.polisBId,
    polisBName: input.polisBName,
    summary: input.summary.trim(),
    resolution: input.resolution.trim(),
    resolvedByUid: input.resolvedByUid,
    resolvedByName: input.resolvedByName,
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function listPolisConflicts(countryCode: string): Promise<PolisConflict[]> {
  const snap = await getDocs(query(collection(db, 'reino_polis_conflicts'), where('countryCode', '==', countryCode)));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PolisConflict, 'id'>) }));
}
