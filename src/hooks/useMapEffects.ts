import { useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import { connectionFromDoc, pulseFromDoc, type ConnectionEffect, type MapEffect, type PulseEffect } from '../utils/mapFx';

const PULSE_LIMIT = 30;

/**
 * Efeitos vivos do mapa, lidos de `map_pulses` (missões concluídas) e `map_connections` (desafios em curso).
 * Só leitura: quem escreve é o servidor (API de missões, serviço de Duelos). Falha de leitura não derruba o
 * mapa — fica sem efeitos.
 */
export function useMapEffects(): MapEffect[] {
  const [pulses, setPulses] = useState<PulseEffect[]>([]);
  const [connections, setConnections] = useState<ConnectionEffect[]>([]);

  useEffect(() => {
    const stopPulses = onSnapshot(
      query(collection(db, 'map_pulses'), orderBy('startedAt', 'desc'), limit(PULSE_LIMIT)),
      (snapshot) => setPulses(snapshot.docs.map((d) => pulseFromDoc(d.id, d.data())).filter((e): e is PulseEffect => e !== null)),
      (failure) => console.error('Erro ao ler pulsos do mapa:', failure)
    );
    const stopConnections = onSnapshot(
      query(collection(db, 'map_connections'), where('state', 'in', ['pending', 'active'])),
      (snapshot) => setConnections(snapshot.docs.map((d) => connectionFromDoc(d.id, d.data())).filter((e): e is ConnectionEffect => e !== null)),
      (failure) => console.error('Erro ao ler conexões do mapa:', failure)
    );
    return () => {
      stopPulses();
      stopConnections();
    };
  }, []);

  return useMemo(() => [...connections, ...pulses], [connections, pulses]);
}
