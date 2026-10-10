import { addDoc, collection, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { isValidCoordinate } from '../utils/cities';

/**
 * Cliente de um projeto divulgado no Mapa das Pólis. Só o líder cria (a regra do Firestore confere), e criar é o
 * **opt-in**: sem entrada, a cidade do cliente não aparece. Não grava nome do cliente — só equipe, cidade e ponto.
 */
export async function addMapClient(project: { id: string; title: string }, city: { name: string; lat: number; lng: number }, uid: string): Promise<void> {
  if (!city.name.trim() || !isValidCoordinate(city.lat, city.lng)) throw new Error('Escolha uma cidade válida.');
  await addDoc(collection(db, 'map_clients'), {
    projectId: project.id,
    teamId: project.id,
    teamName: project.title.slice(0, 80),
    cityName: city.name.slice(0, 80),
    lat: city.lat,
    lng: city.lng,
    createdBy: uid,
    createdAt: serverTimestamp(),
  });
}

export async function removeMapClient(id: string): Promise<void> {
  await deleteDoc(doc(db, 'map_clients', id));
}
