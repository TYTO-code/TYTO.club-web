/**
 * Camada de equipes do mapa (docs/MAPA_DAS_POLIS.md §5): cidades onde cada equipe tem clientes. Tudo puro —
 * cor da equipe, agrupamento por cidade, fatias do ponto repartido e "cliente novo" como efeito `ignite`.
 * Nenhum nome de pessoa ou de cliente entra aqui: só equipe (projeto), cidade e ponto.
 */
import type { GeoPoint, IgniteEffect } from './mapFx';
import { IGNITE_MS } from './mapFx';
import { toVec } from './globe';

/** Um cliente que o líder do projeto **escolheu** divulgar (opt-in por cliente; ver `map_clients`). */
export interface MapClient {
  id: string;
  teamId: string;
  teamName: string;
  cityName: string;
  lat: number;
  lng: number;
  /** ms desde a época; ausente se o servidor ainda não gravou o horário. */
  createdAt?: number;
}

export interface TeamShare {
  teamId: string;
  teamName: string;
  color: string;
  clients: number;
}

export interface TeamCity extends GeoPoint {
  key: string;
  cityName: string;
  teams: TeamShare[];
}

export interface PieSegment {
  teamId: string;
  color: string;
  /** Radianos, começando no topo e seguindo o sentido horário. */
  start: number;
  end: number;
}

/** Cores distintas sobre o fundo escuro; âmbar fica das Pólis, então não está aqui. Mesma lista
 * oferecida ao líder do projeto pra escolher a cor do próprio time (`ProjectMapClients.tsx`). */
export const TEAM_PALETTE = ['#22d3ee', '#a78bfa', '#34d399', '#fb7185', '#60a5fa', '#f472b6', '#a3e635', '#fb923c'] as const;

/** Mesma equipe, mesma cor, sempre: função do id (hash simples), num lugar só — usada só quando o
 * líder ainda não escolheu uma cor própria (`project_stats.mapColor`, ver `colors` abaixo). */
export function teamColor(teamId: string): string {
  let hash = 0;
  for (let i = 0; i < teamId.length; i++) hash = (hash * 31 + teamId.charCodeAt(i)) >>> 0;
  return TEAM_PALETTE[hash % TEAM_PALETTE.length];
}

/** Cor efetiva de uma equipe: a escolhida pelo líder (`colors[teamId]`), senão a derivada do id. */
export function resolveTeamColor(teamId: string, colors?: Readonly<Record<string, string>>): string {
  return colors?.[teamId] ?? teamColor(teamId);
}

/** Duas coordenadas a ~1 km uma da outra são a mesma cidade. */
export function cityKey(lat: number, lng: number): string {
  return `${lat.toFixed(2)},${lng.toFixed(2)}`;
}

/** Clientes → cidades, cada uma com as equipes presentes (ordem estável: mais clientes, depois nome).
 * `colors` sobrepõe a cor derivada do id com a escolhida pelo líder do projeto, por teamId. */
export function cityTeamBreakdown(
  clients: MapClient[],
  hiddenTeams: ReadonlySet<string> = new Set(),
  colors?: Readonly<Record<string, string>>
): TeamCity[] {
  const cities = new Map<string, { city: TeamCity; byTeam: Map<string, TeamShare> }>();
  for (const client of clients) {
    if (hiddenTeams.has(client.teamId)) continue;
    if (!Number.isFinite(client.lat) || !Number.isFinite(client.lng)) continue;
    const key = cityKey(client.lat, client.lng);
    let entry = cities.get(key);
    if (!entry) {
      entry = { city: { key, lat: client.lat, lng: client.lng, cityName: client.cityName, teams: [] }, byTeam: new Map() };
      cities.set(key, entry);
    }
    const share = entry.byTeam.get(client.teamId);
    if (share) share.clients += 1;
    else {
      const created: TeamShare = { teamId: client.teamId, teamName: client.teamName, color: resolveTeamColor(client.teamId, colors), clients: 1 };
      entry.byTeam.set(client.teamId, created);
      entry.city.teams.push(created);
    }
  }
  return [...cities.values()].map(({ city }) => ({
    ...city,
    teams: [...city.teams].sort((a, b) => b.clients - a.clients || a.teamName.localeCompare(b.teamName)),
  }));
}

/** Fatias iguais por equipe (a cidade mostra *quais* equipes estão, não quantos clientes). */
export function pieSegments(teams: Pick<TeamShare, 'teamId' | 'color'>[]): PieSegment[] {
  if (teams.length === 0) return [];
  const step = (Math.PI * 2) / teams.length;
  const top = -Math.PI / 2;
  return teams.map((team, index) => ({ teamId: team.teamId, color: team.color, start: top + index * step, end: top + (index + 1) * step }));
}

/** Equipes que aparecem no mapa, para a legenda (com nº de cidades), em ordem estável. */
export function teamLegend(
  clients: MapClient[],
  colors?: Readonly<Record<string, string>>
): Array<{ teamId: string; teamName: string; color: string; cities: number }> {
  const byTeam = new Map<string, { teamName: string; cities: Set<string> }>();
  for (const client of clients) {
    const entry = byTeam.get(client.teamId) ?? { teamName: client.teamName, cities: new Set<string>() };
    entry.cities.add(cityKey(client.lat, client.lng));
    byTeam.set(client.teamId, entry);
  }
  return [...byTeam.entries()]
    .map(([teamId, { teamName, cities }]) => ({ teamId, teamName, color: resolveTeamColor(teamId, colors), cities: cities.size }))
    .sort((a, b) => b.cities - a.cities || a.teamName.localeCompare(b.teamName));
}

/** Clientes registrados há pouco acendem o ponto na cor da equipe (só quem está com o mapa aberto vê). */
export function igniteEffects(clients: MapClient[], now: number, colors?: Readonly<Record<string, string>>): IgniteEffect[] {
  return clients
    .filter((client) => client.createdAt !== undefined && now - client.createdAt >= 0 && now - client.createdAt < IGNITE_MS)
    .map((client) => ({ kind: 'ignite', id: `ignite_${client.id}`, at: { lat: client.lat, lng: client.lng }, startedAt: client.createdAt!, color: resolveTeamColor(client.teamId, colors) }));
}

/**
 * "Território" de uma equipe: uma mancha de cor por cidade, mais forte quanto mais clientes da MESMA
 * equipe houver ali perto (não só naquela cidade — cidades próximas se reforçam). Camada visual à
 * parte da pizza por cidade (`pieSegments`): as duas convivem, a mancha por baixo, a pizza por cima.
 */
export interface TerritoryBlob extends GeoPoint {
  teamId: string;
  color: string;
  /** 0–1, sem unidade: só serve para comparar manchas entre si (mais forte = mais clientes por perto). */
  intensity: number;
}

/** Além disso (em graus, distância angular na esfera), uma cidade não reforça mais a mancha da outra. */
export const TERRITORY_RAIO_GRAUS = 12;
/** Quão rápido a influência cai com a distância dentro do raio (maior = cai mais rápido). */
const TERRITORY_QUEDA = 2;
/** Suaviza a conversão peso→intensidade (0–1): sem teto artificial, mas com retorno decrescente. */
const TERRITORY_SATURACAO = 3;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Distância angular entre dois pontos da esfera, em graus (0 = mesmo ponto; 180 = antípodas). */
function distanciaAngularGraus(a: GeoPoint, b: GeoPoint): number {
  const va = toVec(a.lat, a.lng);
  const vb = toVec(b.lat, b.lng);
  const produto = Math.max(-1, Math.min(1, va.x * vb.x + va.y * vb.y + va.z * vb.z));
  return (Math.acos(produto) * 180) / Math.PI;
}

/**
 * Uma mancha por (cidade, equipe presente nela). A força de cada uma soma a contribuição de **todas**
 * as cidades da mesma equipe dentro de `TERRITORY_RAIO_GRAUS`, decaindo com a distância — por isso um
 * cluster de cidades próximas da mesma equipe fica mais forte que uma cidade isolada com o mesmo total
 * de clientes.
 */
export function territoryBlobs(
  clients: MapClient[],
  hiddenTeams: ReadonlySet<string> = new Set(),
  colors?: Readonly<Record<string, string>>
): TerritoryBlob[] {
  const cidades = cityTeamBreakdown(clients, hiddenTeams, colors);

  const pontosPorEquipe = new Map<string, Array<GeoPoint & { clients: number }>>();
  for (const cidade of cidades) {
    for (const equipe of cidade.teams) {
      const lista = pontosPorEquipe.get(equipe.teamId) ?? [];
      lista.push({ lat: cidade.lat, lng: cidade.lng, clients: equipe.clients });
      pontosPorEquipe.set(equipe.teamId, lista);
    }
  }

  const manchas: TerritoryBlob[] = [];
  for (const cidade of cidades) {
    for (const equipe of cidade.teams) {
      const pontos = pontosPorEquipe.get(equipe.teamId) ?? [];
      let peso = 0;
      for (const ponto of pontos) {
        const distancia = distanciaAngularGraus(cidade, ponto);
        if (distancia > TERRITORY_RAIO_GRAUS) continue;
        peso += ponto.clients * Math.exp(-TERRITORY_QUEDA * (distancia / TERRITORY_RAIO_GRAUS));
      }
      manchas.push({
        lat: cidade.lat,
        lng: cidade.lng,
        teamId: equipe.teamId,
        color: equipe.color,
        intensity: clamp01(peso / (peso + TERRITORY_SATURACAO)),
      });
    }
  }
  return manchas;
}

/** `map_clients/{id}` → cliente do mapa. Documento malformado vira `null`. */
export function mapClientFromDoc(id: string, data: Record<string, unknown>): MapClient | null {
  const { teamId, teamName, cityName, lat, lng } = data;
  if (typeof teamId !== 'string' || !teamId || typeof lat !== 'number' || typeof lng !== 'number') return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  const raw = data.createdAt as { toMillis?: () => number; seconds?: number } | number | null | undefined;
  const createdAt = typeof raw === 'number' ? raw : raw && typeof raw.toMillis === 'function' ? raw.toMillis() : raw && typeof raw.seconds === 'number' ? raw.seconds * 1000 : undefined;
  return {
    id,
    teamId,
    teamName: typeof teamName === 'string' && teamName ? teamName : teamId,
    cityName: typeof cityName === 'string' ? cityName : '',
    lat,
    lng,
    createdAt,
  };
}
