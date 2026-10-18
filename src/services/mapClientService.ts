import { addDoc, collection, deleteDoc, doc, getDocs, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { db } from './firebase';
import { isValidCoordinate } from '../utils/cities';
import { TEAM_PALETTE } from '../utils/mapTeams';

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

/**
 * Cor da equipe no Mapa das Pólis, escolhida pelo líder do projeto (`project_stats.mapColor`),
 * dentre `TEAM_PALETTE` — sem repetir a cor de outro projeto (checagem melhor-esforço, sem
 * transação: risco de corrida é baixo e o pior caso é duas equipes raramente coincidirem a cor por
 * um instante, nada financeiro). A regra do Firestore confere que só o líder grava.
 */
export async function setProjectMapColor(projectId: string, color: string): Promise<void> {
  if (!TEAM_PALETTE.includes(color as (typeof TEAM_PALETTE)[number])) {
    throw new Error('Cor inválida — escolha uma das cores da paleta.');
  }
  const snap = await getDocs(query(collection(db, 'project_stats'), where('mapColor', '==', color)));
  if (snap.docs.some((d) => d.id !== projectId)) {
    throw new Error('Essa cor já está em uso por outro projeto — escolha outra.');
  }
  await updateDoc(doc(db, 'project_stats', projectId), { mapColor: color });
}
