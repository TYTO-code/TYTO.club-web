import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import { mapClientFromDoc, type MapClient } from '../utils/mapTeams';

/** Clientes divulgados no mapa (`map_clients`), de todas as equipes ou só de um projeto. Falha = lista vazia. */
export function useMapClients(projectId?: string): { clients: MapClient[]; loading: boolean } {
  const [state, setState] = useState<{ key: string; clients: MapClient[] } | null>(null);
  const key = projectId ?? '*';

  useEffect(() => {
    const source = projectId ? query(collection(db, 'map_clients'), where('projectId', '==', projectId)) : collection(db, 'map_clients');
    return onSnapshot(
      source,
      (snapshot) => setState({ key, clients: snapshot.docs.map((d) => mapClientFromDoc(d.id, d.data())).filter((c): c is MapClient => c !== null) }),
      (failure) => {
        console.error('Erro ao ler clientes do mapa:', failure);
        setState({ key, clients: [] });
      }
    );
  }, [projectId, key]);

  return { clients: state?.key === key ? state.clients : [], loading: state?.key !== key };
}
