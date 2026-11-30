import { addDoc, collection, deleteField, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { openMandate } from './mandateService';
import { isValidCoordinate } from '../utils/cities';
import type { PolisOperationalRole } from '../types/polis';
import type { MandateOrigin } from '../types/mandate';

/** Onde a Pólis fica: a cidade e o ponto exato (graus). */
export interface PolisLocation {
  cityName: string;
  lat: number;
  lng: number;
}

function assertLocation(location: PolisLocation): void {
  if (!location.cityName.trim() || !isValidCoordinate(location.lat, location.lng)) {
    throw new Error('Escolha uma cidade válida para a Pólis.');
  }
}

export async function createPolis(name: string, countryCode: string, location: PolisLocation): Promise<void> {
  assertLocation(location);
  await addDoc(collection(db, 'polis'), {
    name,
    countryCode,
    cityName: location.cityName.trim(),
    lat: location.lat,
    lng: location.lng,
    tribunoUid: null,
    createdAt: serverTimestamp(),
  });
}

/** Define (ou corrige) a cidade de uma Pólis já existente — só admin/Conselheiro (regras do Firestore). */
export async function setPolisLocation(polisId: string, location: PolisLocation): Promise<void> {
  assertLocation(location);
  await updateDoc(doc(db, 'polis', polisId), {
    cityName: location.cityName.trim(),
    lat: location.lat,
    lng: location.lng,
  });
}

/**
 * Aplica o vencedor de uma eleição de Tribuno (Carta Institucional, Art. V) — ver
 * `electionService.ts`. Abre o registro de mandato (`docs/REGISTRO_TRIBUNOS.md`). Quem fecha é a
 * TYTO.club-API (`/api/tribuno`): destituição/não-renovação votada pelo Conselho ou renúncia.
 */
export async function assignTribuno(
  polisId: string,
  uid: string,
  name: string,
  countryCode: string,
  polisName: string,
  tier: string,
  origin: MandateOrigin = 'eleicao',
  electionId?: string
): Promise<void> {
  // Posse nova apaga o motivo da vacância anterior (`tribunoVacancy`, gravado pela API).
  await updateDoc(doc(db, 'polis', polisId), { tribunoUid: uid, tribunoVacancy: deleteField() });
  await openMandate({ role: 'tribuno', uid, name, countryCode, polisId, polisName, tierAtStart: tier, origin, electionId });
}

/**
 * Nomeação de responsável operacional local — poder exclusivo do Tribuno
 * (`docs/ADMINISTRACAO_POLIS.md` Art. 2º §2º-§3º). Recebe a lista atual (já
 * carregada pela página) e grava a lista completa de volta, já que é um
 * array de objetos — não dá pra usar arrayUnion/arrayRemove por igualdade.
 */
export async function nominateOperationalRole(
  polisId: string,
  currentRoles: PolisOperationalRole[],
  nomination: { uid: string; name: string; role: string }
): Promise<void> {
  const nextRoles: PolisOperationalRole[] = [
    ...currentRoles,
    { ...nomination, nominatedAt: new Date().toISOString() },
  ];
  await updateDoc(doc(db, 'polis', polisId), { operationalRoles: nextRoles });
}

export async function removeOperationalRole(
  polisId: string,
  currentRoles: PolisOperationalRole[],
  uid: string
): Promise<void> {
  const nextRoles = currentRoles.filter((entry) => entry.uid !== uid);
  await updateDoc(doc(db, 'polis', polisId), { operationalRoles: nextRoles });
}
