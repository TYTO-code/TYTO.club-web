import { useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import { polisCoordinates } from '../utils/globe';
import {
  codeEventFromDoc,
  connectionFromDoc,
  pulseFromDoc,
  transferFromDoc,
  type CommitEffect,
  type ConnectionEffect,
  type GeoPoint,
  type MapEffect,
  type PulseEffect,
  type PullRequestEffect,
  type TransferEffect,
} from '../utils/mapFx';
import type { Polis } from '../types/polis';

const PULSE_LIMIT = 30;
const TRANSFER_LIMIT = 30;
const CODE_EVENT_LIMIT = 30;

/**
 * Efeitos vivos do mapa, lidos de `map_pulses` (missões concluídas), `map_connections` (desafios em curso) e
 * `map_transfers` (Dracmas entre Pólis) e `map_code_events` (commits e pull requests da org no GitHub). Só leitura: quem escreve é o servidor (API de missões/economia,
 * serviço de Duelos). Falha de leitura não derruba o mapa — fica sem efeitos.
 *
 * `map_transfers` não traz lat/lng (ao contrário de `map_pulses`/`map_connections`): para não custar nenhuma
 * leitura extra ao servidor, o documento só leva `fromPolisId`/`toPolisId` e a posição é resolvida aqui, com
 * a lista de Pólis que a própria página já assina (`usePolisList`/`usePolisPresence`) — recebida em `polisList`.
 */
export function useMapEffects(polisList: Polis[] = []): MapEffect[] {
  const [pulses, setPulses] = useState<PulseEffect[]>([]);
  const [connections, setConnections] = useState<ConnectionEffect[]>([]);
  const [transfers, setTransfers] = useState<TransferEffect[]>([]);
  const [codeEvents, setCodeEvents] = useState<Array<CommitEffect | PullRequestEffect>>([]);

  const resolvePolis = useMemo(() => {
    const byId = new Map(polisList.map((polis) => [polis.id, polis]));
    return (polisId: string): { point: GeoPoint; cityName?: string } | null => {
      const polis = byId.get(polisId);
      if (!polis) return null;
      const point = polisCoordinates({ id: polis.id, countryCode: polis.countryCode, lat: polis.lat, lng: polis.lng });
      if (!point) return null;
      return { point, cityName: polis.cityName };
    };
  }, [polisList]);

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
    const stopTransfers = onSnapshot(
      query(collection(db, 'map_transfers'), orderBy('startedAt', 'desc'), limit(TRANSFER_LIMIT)),
      (snapshot) => setTransfers(snapshot.docs.map((d) => transferFromDoc(d.id, d.data(), resolvePolis)).filter((e): e is TransferEffect => e !== null)),
      (failure) => console.error('Erro ao ler transferências do mapa:', failure)
    );
    const stopCodeEvents = onSnapshot(
      query(collection(db, 'map_code_events'), orderBy('startedAt', 'desc'), limit(CODE_EVENT_LIMIT)),
      (snapshot) =>
        setCodeEvents(
          snapshot.docs
            .map((d) => codeEventFromDoc(d.id, d.data(), resolvePolis))
            .filter((e): e is CommitEffect | PullRequestEffect => e !== null)
        ),
      (failure) => console.error('Erro ao ler commits e PRs do mapa:', failure)
    );
    return () => {
      stopPulses();
      stopCodeEvents();
      stopConnections();
      stopTransfers();
    };
  }, [resolvePolis]);

  return useMemo(() => [...connections, ...pulses, ...transfers, ...codeEvents], [connections, pulses, transfers, codeEvents]);
}
