import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';

/** Códigos das Colônias administradas pelo reino de `countryCode`, em ordem. */
export function useColonies(countryCode: string): string[] {
  const [colonies, setColonies] = useState<string[]>([]);

  useEffect(() => {
    setColonies([]);
    return onSnapshot(
      query(collection(db, 'reinos'), where('metropoleCountryCode', '==', countryCode)),
      (snap) => setColonies(snap.docs.map((d) => d.id).sort()),
      (error) => console.error('Erro ao carregar as Colônias do reino:', error)
    );
  }, [countryCode]);

  return colonies;
}
