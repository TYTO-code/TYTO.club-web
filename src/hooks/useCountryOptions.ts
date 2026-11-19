import { useMemo, useSyncExternalStore } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import { COUNTRY_OPTIONS, type CountryOption } from '../constants/countries';
import { mergeCountryOptions, type RegisteredCountry } from '../utils/countryRegistry';

/**
 * Países cadastrados em runtime (`countries/{code}`), uma única assinatura compartilhada por todas as
 * telas. Antes do primeiro snapshot (ou se a leitura falhar) vale só a lista fixa.
 */
let registered: RegisteredCountry[] = [];
const listeners = new Set<() => void>();
let unsubscribe: (() => void) | null = null;

function ensureSubscription() {
  if (unsubscribe) return;
  unsubscribe = onSnapshot(
    collection(db, 'countries'),
    (snapshot) => {
      registered = snapshot.docs.map((docSnap) => ({ code: docSnap.id, name: String(docSnap.data().name ?? '') }));
      listeners.forEach((listener) => listener());
    },
    (error) => console.error('Erro ao carregar países cadastrados:', error)
  );
}

function subscribe(listener: () => void) {
  ensureSubscription();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && unsubscribe) {
      unsubscribe();
      unsubscribe = null;
    }
  };
}

const getSnapshot = () => registered;

/** Lista fixa + países cadastrados por Conselheiros. Substitui o uso direto de `COUNTRY_OPTIONS` nas telas. */
export function useCountryOptions(): CountryOption[] {
  const current = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return useMemo(() => mergeCountryOptions(COUNTRY_OPTIONS, current), [current]);
}
