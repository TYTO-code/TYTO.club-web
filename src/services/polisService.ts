import { addDoc, collection, doc, getDoc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { openMandate } from './mandateService';
import { isValidCoordinate } from '../utils/cities';
import { isValidCountryCode, normalizeCountryCode } from '../utils/countryRegistry';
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

/**
 * Conselheiro abre a primeira Pólis num país que ainda não está cadastrado. Um único lote grava o país
 * (`countries/{code}`), o Reino como Colônia da Metrópole do Conselheiro (`reinos/{code}`, Art. 2º de
 * `docs/COLONIAS_E_METROPOLES.md`) e a Pólis — as regras do Firestore exigem os três juntos.
 */
export async function createPolisInNewCountry(input: {
  polisName: string;
  countryCode: string;
  countryName: string;
  metropoleCountryCode: string;
  uid: string;
  location: PolisLocation;
}): Promise<string> {
  assertLocation(input.location);
  const code = normalizeCountryCode(input.countryCode);
  const countryName = input.countryName.trim();
  if (!isValidCountryCode(code) || ['GB', 'GLOBAL'].includes(code)) throw new Error('Informe o código do país com 2 letras (ex.: AR).');
  if (!countryName || countryName.length > 60) throw new Error('Informe o nome do país (até 60 caracteres).');
  if (code === input.metropoleCountryCode) throw new Error('Esse país já é o seu reino.');
  if ((await getDoc(doc(db, 'countries', code))).exists()) throw new Error('Esse país já está cadastrado — escolha-o na lista.');

  const batch = writeBatch(db);
  batch.set(doc(db, 'countries', code), {
    name: countryName,
    createdByUid: input.uid,
    createdAt: serverTimestamp(),
    metropoleCountryCode: input.metropoleCountryCode,
  });
  batch.set(doc(db, 'reinos', code), {
    metropoleCountryCode: input.metropoleCountryCode,
    metropoleAssignedAt: serverTimestamp(),
    metropoleAssignedByUid: input.uid,
  });
  const polisRef = doc(collection(db, 'polis'));
  batch.set(polisRef, {
    name: input.polisName,
    countryCode: code,
    cityName: input.location.cityName.trim(),
    lat: input.location.lat,
    lng: input.location.lng,
    tribunoUid: null,
    createdAt: serverTimestamp(),
  });
  await batch.commit();
  return code;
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
 * `electionService.ts`. Abre o registro de mandato (`docs/REGISTRO_TRIBUNOS.md`) — v1: só abertura,
 * nenhum fluxo de destituição/renúncia de Tribuno existe ainda pra fechá-lo (limitação documentada
 * no checklist).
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
  await updateDoc(doc(db, 'polis', polisId), { tribunoUid: uid });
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
