import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useColonies } from './useColonies';
import { removalTargets, type RemovalCandidateDoc, type RemovalTarget } from '../utils/memberRemoval';

/** Contas que o Rex de `countryCode` pode propor remover: as do próprio reino e as das Colônias que
 * ele administra. Quem decide de fato é a API. */
export function useRemovalTargets(countryCode: string) {
  const colonies = useColonies(countryCode);
  const [docs, setDocs] = useState<RemovalCandidateDoc[]>([]);

  const countries = [countryCode, ...colonies].join(',');

  useEffect(() => {
    setDocs([]);
    const codes = countries.split(',');
    const chunks: string[][] = [];
    // O operador `in` do Firestore aceita até 30 valores.
    for (let i = 0; i < codes.length; i += 30) chunks.push(codes.slice(i, i + 30));
    const results: RemovalCandidateDoc[][] = chunks.map(() => []);
    const unsubscribes = chunks.map((chunk, index) =>
      onSnapshot(
        query(collection(db, 'users'), where('countryCode', 'in', chunk)),
        (snap) => {
          results[index] = snap.docs.map((d) => ({ ...(d.data() as Omit<RemovalCandidateDoc, 'uid'>), uid: d.id }));
          setDocs(results.flat());
        },
        (error) => console.error('Erro ao carregar os membros:', error)
      )
    );
    return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
  }, [countries]);

  const targets: RemovalTarget[] = removalTargets(docs, countryCode);
  return targets;
}
