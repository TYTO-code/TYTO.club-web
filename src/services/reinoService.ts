import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { Reino } from '../types/reino';

export async function getReino(countryCode: string): Promise<Reino> {
  const snap = await getDoc(doc(db, 'reinos', countryCode));
  return {
    countryCode,
    metropoleCountryCode: (snap.data()?.metropoleCountryCode as string | undefined) ?? null,
    metropoleAssignedAt: snap.data()?.metropoleAssignedAt,
    metropoleAssignedByUid: snap.data()?.metropoleAssignedByUid,
  };
}

/**
 * Designação de Metrópole é permanente (`docs/COLONIAS_E_METROPOLES.md` Art. 2º §4º) — a
 * checagem abaixo só produz uma mensagem legível; a garantia real está em `firestore.rules`
 * (`allow update: if ... resource.data.metropoleCountryCode == null`).
 */
export async function assignMetropole(
  coloniaCountryCode: string,
  metropoleCountryCode: string,
  adminUid: string
): Promise<void> {
  if (coloniaCountryCode === metropoleCountryCode) {
    throw new Error('Uma Colônia não pode ser sua própria Metrópole.');
  }

  const ref = doc(db, 'reinos', coloniaCountryCode);
  const existing = await getDoc(ref);
  if (existing.exists() && existing.data()?.metropoleCountryCode) {
    throw new Error('Este reino já tem Metrópole designada — a designação é permanente (Art. 2º §4º).');
  }

  await setDoc(
    ref,
    { metropoleCountryCode, metropoleAssignedAt: serverTimestamp(), metropoleAssignedByUid: adminUid },
    { merge: true }
  );
}
