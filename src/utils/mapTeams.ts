/**
 * Camada de equipes do mapa (docs/MAPA_DAS_POLIS.md §5): cidades onde cada equipe tem clientes. Tudo puro —
 * cor da equipe, agrupamento por cidade, fatias do ponto repartido e "cliente novo" como efeito `ignite`.
 * Nenhum nome de pessoa ou de cliente entra aqui: só equipe (projeto), cidade e ponto.
 */
import type { GeoPoint, IgniteEffect } from './mapFx';
import { IGNITE_MS } from './mapFx';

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

/** Cores distintas sobre o fundo escuro; âmbar fica das Pólis, então não está aqui. */
export const TEAM_PALETTE = ['#22d3ee', '#a78bfa', '#34d399', '#fb7185', '#60a5fa', '#f472b6', '#a3e635', '#fb923c'] as const;

/** Mesma equipe, mesma cor, sempre: função do id (hash simples), num lugar só. */
export function teamColor(teamId: string): string {
  let hash = 0;
  for (let i = 0; i < teamId.length; i++) hash = (hash * 31 + teamId.charCodeAt(i)) >>> 0;
  return TEAM_PALETTE[hash % TEAM_PALETTE.length];
}

/** Duas coordenadas a ~1 km uma da outra são a mesma cidade. */
export function cityKey(lat: number, lng: number): string {
  return `${lat.toFixed(2)},${lng.toFixed(2)}`;
}

/** Clientes → cidades, cada uma com as equipes presentes (ordem estável: mais clientes, depois nome). */
export function cityTeamBreakdown(clients: MapClient[], hiddenTeams: ReadonlySet<string> = new Set()): TeamCity[] {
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
      const created: TeamShare = { teamId: client.teamId, teamName: client.teamName, color: teamColor(client.teamId), clients: 1 };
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
export function teamLegend(clients: MapClient[]): Array<{ teamId: string; teamName: string; color: string; cities: number }> {
  const byTeam = new Map<string, { teamName: string; cities: Set<string> }>();
  for (const client of clients) {
    const entry = byTeam.get(client.teamId) ?? { teamName: client.teamName, cities: new Set<string>() };
    entry.cities.add(cityKey(client.lat, client.lng));
    byTeam.set(client.teamId, entry);
  }
  return [...byTeam.entries()]
    .map(([teamId, { teamName, cities }]) => ({ teamId, teamName, color: teamColor(teamId), cities: cities.size }))
    .sort((a, b) => b.cities - a.cities || a.teamName.localeCompare(b.teamName));
}

/** Clientes registrados há pouco acendem o ponto na cor da equipe (só quem está com o mapa aberto vê). */
export function igniteEffects(clients: MapClient[], now: number): IgniteEffect[] {
  return clients
    .filter((client) => client.createdAt !== undefined && now - client.createdAt >= 0 && now - client.createdAt < IGNITE_MS)
    .map((client) => ({ kind: 'ignite', id: `ignite_${client.id}`, at: { lat: client.lat, lng: client.lng }, startedAt: client.createdAt!, color: teamColor(client.teamId) }));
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
