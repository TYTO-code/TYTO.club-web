import { useEffect, useMemo, useState } from 'react';
import { collection, doc, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import { polisCoordinates } from '../utils/globe';
import {
  codeEventFromDoc,
  emissionFromDoc,
  connectionFromDoc,
  projectLinkEffects,
  lastCommitByPolis,
  pulseFromDoc,
  parsePolisLinks,
  type PolisLinkData,
  transferFromDoc,
  type ConnectionEffect,
  type GeoPoint,
  type MapEffect,
  type PulseEffect,
  type TransferEffect,
} from '../utils/mapFx';
import { fetchPolisLinks } from '../services/polisLinkService';
import type { Polis } from '../types/polis';


const PULSE_LIMIT = 30;
const TRANSFER_LIMIT = 30;
const CODE_EVENT_LIMIT = 30;
const EMISSION_LIMIT = 15;

/**
 * Efeitos vivos do mapa, lidos de `map_pulses` (missões concluídas), `map_connections` (desafios em curso) e
 * `map_transfers` (Dracmas entre Pólis) `map_code_events` (atividade da org no GitHub: commits, PRs, reviews, issues, releases, CI) e
 * `map_emissions` (Dracmas emitidos). Só leitura: quem escreve é o servidor (API de missões/economia,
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
  const [codeEvents, setCodeEvents] = useState<MapEffect[]>([]);
  const [emissions, setEmissions] = useState<MapEffect[]>([]);
  const [projectLinks, setProjectLinks] = useState<PolisLinkData[]>([]);
  const [linksSince] = useState(() => Date.now());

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
            .filter((e): e is NonNullable<typeof e> => e !== null)
        ),
      (failure) => console.error('Erro ao ler atividade da org no mapa:', failure)
    );
    const stopEmissions = onSnapshot(
      query(collection(db, 'map_emissions'), orderBy('startedAt', 'desc'), limit(EMISSION_LIMIT)),
      (snapshot) =>
        setEmissions(
          snapshot.docs.map((d) => emissionFromDoc(d.id, d.data(), resolvePolis)).filter((e): e is NonNullable<typeof e> => e !== null)
        ),
      (failure) => console.error('Erro ao ler emissões do mapa:', failure)
    );
    return () => {
      stopPulses();
      stopCodeEvents();
      stopEmissions();
      stopConnections();
      stopTransfers();
    };
  }, [resolvePolis]);

  // Linhas por projeto em comum: a API recalcula só quando um projeto ou a Pólis de um membro muda e guarda o
  // resultado em `map_project_links/current`; aqui só se escuta esse documento (sem nome de ninguém, sem releitura
  // por tempo). Se a leitura for negada (regras ainda não publicadas), pede uma vez à API.
  useEffect(() => {
    let cancelled = false;
    const stop = onSnapshot(
      doc(db, 'map_project_links', 'current'),
      (snapshot) => !cancelled && setProjectLinks(parsePolisLinks(snapshot.data()?.links)),
      () =>
        fetchPolisLinks()
          .then((links) => !cancelled && setProjectLinks(links))
          .catch((failure) => console.error('Erro ao ler ligações entre Pólis:', failure)),
    );
    return () => {
      cancelled = true;
      stop();
    };
  }, []);
  const projectLines = useMemo(() => projectLinkEffects(projectLinks, resolvePolis, linksSince, lastCommitByPolis(codeEvents)), [projectLinks, resolvePolis, linksSince, codeEvents]);

  return useMemo(
    () => [...connections, ...projectLines, ...pulses, ...transfers, ...emissions, ...codeEvents],
    [connections, projectLines, pulses, transfers, emissions, codeEvents],
  );
}
