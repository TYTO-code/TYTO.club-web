import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { Eleicao } from '../types/eleicao';

/**
 * Toda eleição (Tribuno ou Conselho) de um país, sem paginação — mesmo
 * padrão de baixo-volume já usado em `usePolisList.ts`/`useMyDisputes.ts`.
 * A página fatia essa lista única em "para você"/"abertas"/"resultados".
 */
export function useEleicoesForCountry(countryCode?: string): { eleicoes: Eleicao[]; loading: boolean } {
  const [eleicoes, setEleicoes] = useState<Eleicao[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!countryCode) {
      setEleicoes([]);
      setLoading(false);
      return;
    }

    const unsubscribe = onSnapshot(
      query(collection(db, 'eleicoes'), where('countryCode', '==', countryCode)),
      (snapshot) => {
        setEleicoes(snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<Eleicao, 'id'>) })));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar eleições:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [countryCode]);

  return { eleicoes, loading };
}

export function useEleicao(eleicaoId?: string): { eleicao: Eleicao | null; loading: boolean } {
  const [eleicao, setEleicao] = useState<Eleicao | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!eleicaoId) {
      setEleicao(null);
      setLoading(false);
      return;
    }

    const unsubscribe = onSnapshot(
      doc(db, 'eleicoes', eleicaoId),
      (snapshot) => {
        setEleicao(snapshot.exists() ? ({ id: snapshot.id, ...(snapshot.data() as Omit<Eleicao, 'id'>) }) : null);
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar eleição:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [eleicaoId]);

  return { eleicao, loading };
}
