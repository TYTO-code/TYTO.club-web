import { useEffect, useMemo, useState } from 'react';
import { Globe2, Loader2, Maximize2, MapPin, Minimize2, Pause, Play, Users } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import PolisGlobe, { type GlobeMarker } from '../components/map/PolisGlobe';
import PolisCard from '../components/map/PolisCard';
import PotDonationPanel from '../components/dracmas/PotDonationPanel';
import { useUserData } from '../hooks/useUserData';
import { usePolisPresence } from '../hooks/usePolisPresence';
import { useMapEffects } from '../hooks/useMapEffects';
import { describeEffect } from '../utils/mapFx';
import { useMapClients } from '../hooks/useMapClients';
import { useProjectMapColors } from '../hooks/useProjectMapColors';
import { cityTeamBreakdown, teamLegend, territoryBlobs } from '../utils/mapTeams';
import { useCountryOptions } from '../hooks/useCountryOptions';
import type { CountryOption } from '../constants/countries';
import { polisCoordinates, reinoEdges as computeReinoEdges } from '../utils/globe';
import { useReinoStatus } from '../hooks/useReinoStatus';

function countryName(options: CountryOption[], code?: string): string {
  const option = options.find((item) => item.code === code);
  // O rótulo traz bandeira e sigla ("🇧🇷 Brasil (BR)"): para o texto corrido, só o nome.
  return option ? option.label.replace(/^\S+\s/, '').replace(/\s\(\w+\)$/, '') : (code ?? '—');
}

/**
 * Mapa das Pólis: cada ponto do globo é uma Pólis com pelo menos um membro. A lista ao lado é o
 * caminho por teclado/leitor de tela e o único jeito de ler os dados no celular sem arrastar o globo.
 */
export default function MapaPolisPage() {
  const countryOptions = useCountryOptions();
  const { presence, loading, error } = usePolisPresence();
  const { userData } = useUserData();
  const polisList = useMemo(() => presence.map((row) => row.polis), [presence]);
  const effects = useMapEffects(polisList);
  const { clients: mapClients } = useMapClients();
  const teamColors = useProjectMapColors();
  /** As duas camadas ligam/desligam independentes uma da outra (nunca exclusivas entre si). */
  const [showPolis, setShowPolis] = useState(true);
  const [showTeams, setShowTeams] = useState(false);
  /** Como mostrar a camada de equipes: só a pizza por cidade, só a mancha de território, ou as duas. */
  const [clientView, setClientView] = useState<'pie' | 'territory' | 'both'>('both');
  const [hiddenTeams, setHiddenTeams] = useState<ReadonlySet<string>>(new Set());
  const legend = useMemo(() => teamLegend(mapClients, teamColors), [mapClients, teamColors]);
  const teamCities = useMemo(() => cityTeamBreakdown(mapClients, hiddenTeams, teamColors), [mapClients, hiddenTeams, teamColors]);
  const territory = useMemo(() => territoryBlobs(mapClients, hiddenTeams, teamColors), [mapClients, hiddenTeams, teamColors]);
  const toggleTeam = (teamId: string) =>
    setHiddenTeams((current) => {
      const next = new Set(current);
      if (!next.delete(teamId)) next.add(teamId);
      return next;
    });
  const activity = useMemo(() => effects.map((e) => ({ id: e.id, text: describeEffect(e) })).filter((a): a is { id: string; text: string } => !!a.text).slice(0, 5), [effects]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);

  useEffect(() => {
    if (!fullscreen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreen]);

  const located = useMemo(
    () =>
      presence
        .map((row) => ({ ...row, coords: polisCoordinates({ id: row.polis.id, countryCode: row.polis.countryCode, lat: row.polis.lat, lng: row.polis.lng }) }))
        .sort((a, b) => b.members - a.members || a.polis.name.localeCompare(b.polis.name)),
    [presence]
  );

  const maxMembers = Math.max(1, ...located.map((row) => row.members));
  const locatedWithCoords = useMemo(() => located.filter((row) => row.coords), [located]);
  const markers: GlobeMarker[] = useMemo(
    () => locatedWithCoords.map((row) => ({ id: row.polis.id, lat: row.coords!.lat, lng: row.coords!.lng, weight: row.members / maxMembers })),
    [locatedWithCoords, maxMembers]
  );
  const { statuses: reinoStatuses } = useReinoStatus();
  const reinoEdges = useMemo(
    () =>
      computeReinoEdges(
        locatedWithCoords.map((row) => {
          const code = row.polis.countryCode;
          const base = { id: row.polis.id, lat: row.coords!.lat, lng: row.coords!.lng };
          if (!code) return { ...base, reino: null };
          const status = reinoStatuses[code];
          return { ...base, reino: status?.isColonia ? status.metropoleCountryCode : code };
        })
      ),
    [locatedWithCoords, reinoStatuses]
  );

  const totalMembers = located.reduce((sum, row) => sum + row.members, 0);
  const countries = new Set(located.map((row) => row.polis.countryCode).filter(Boolean)).size;
  const focusId = hoveredId ?? selectedId;
  const focus = located.find((row) => row.polis.id === focusId);
  const anyApproximate = located.some((row) => row.coords?.approximate);
  const selected = located.find((row) => row.polis.id === selectedId) ?? null;

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-amber-500/30">
      <Navbars />

      <main className="container mx-auto px-4 py-8 max-w-7xl">
        <header className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-3 text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
              <Globe2 className="w-7 h-7 text-amber-400" aria-hidden="true" /> Mapa das Pólis
            </h1>
          </div>
          <dl className="flex gap-6 font-mono text-xs">
            {[
              ['Pólis ativas', located.length],
              ['Membros', totalMembers],
              ['Países', countries],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-[10px] uppercase tracking-widest text-slate-500">{label}</dt>
                <dd className="text-xl font-black text-amber-300 tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </header>

        {legend.length > 0 && (
          <div role="group" aria-label="Camadas do mapa (ligam e desligam independentes)" className="mb-3 flex flex-wrap items-center gap-2">
            {(
              [
                ['polis', 'Pólis', showPolis, setShowPolis],
                ['teams', 'Clientes por equipe', showTeams, setShowTeams],
              ] as const
            ).map(([id, label, ativo, setAtivo]) => (
              <button
                key={id}
                type="button"
                aria-pressed={ativo}
                onClick={() => setAtivo(!ativo)}
                className={`rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-widest transition-colors ${
                  ativo ? 'border-amber-500/60 bg-amber-500/10 text-amber-300' : 'border-white/10 text-slate-400 hover:bg-white/5'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {legend.length > 0 && showTeams && (
          <div role="group" aria-label="Como mostrar os clientes" className="mb-3 flex flex-wrap items-center gap-2">
            {(
              [
                ['pie', 'Pizza por cidade'],
                ['territory', 'Mancha por território'],
                ['both', 'Os dois'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={clientView === id}
                onClick={() => setClientView(id)}
                className={`rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-widest transition-colors ${
                  clientView === id ? 'border-violet-500/60 bg-violet-500/10 text-violet-300' : 'border-white/10 text-slate-400 hover:bg-white/5'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section
            aria-label="Globo"
            data-tutorial="map-globe"
            className={
              fullscreen
                ? 'fixed inset-0 z-50 rounded-none border-0 bg-black'
                : 'relative h-[56vh] min-h-[340px] lg:h-[calc(100vh-14rem)] rounded-xl border border-cyan-500/15 bg-black/60 overflow-hidden'
            }
          >
            <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,rgba(120,220,255,0.06),transparent_65%)]" />
            <button
              type="button"
              onClick={() => setFullscreen((current) => !current)}
              aria-label={fullscreen ? 'Sair da tela cheia' : 'Ver o mapa em tela cheia'}
              className="absolute right-3 top-3 z-10 rounded-lg border border-white/10 bg-black/70 p-2 text-slate-300 backdrop-blur hover:border-amber-500/40 hover:text-amber-300"
            >
              {fullscreen ? <Minimize2 className="w-4 h-4" aria-hidden="true" /> : <Maximize2 className="w-4 h-4" aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={() => setAutoRotate((current) => !current)}
              aria-pressed={!autoRotate}
              aria-label={autoRotate ? 'Parar o giro do mapa' : 'Retomar o giro do mapa'}
              className="absolute right-14 top-3 z-10 rounded-lg border border-white/10 bg-black/70 p-2 text-slate-300 backdrop-blur hover:border-amber-500/40 hover:text-amber-300"
            >
              {autoRotate ? <Pause className="w-4 h-4" aria-hidden="true" /> : <Play className="w-4 h-4" aria-hidden="true" />}
            </button>
            {loading ? (
              <div role="status" className="absolute inset-0 flex items-center justify-center gap-2 text-xs font-mono text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> Localizando as Pólis…
              </div>
            ) : (
              <PolisGlobe
                markers={showPolis ? markers : []}
                selectedId={selectedId}
                hoveredId={hoveredId}
                onHover={setHoveredId}
                onSelect={setSelectedId}
                effects={effects}
                teamCities={showTeams && clientView !== 'territory' ? teamCities : undefined}
                territory={showTeams && clientView !== 'pie' ? territory : undefined}
                clients={mapClients}
                teamColors={teamColors}
                reinoEdges={showPolis ? reinoEdges : undefined}
                autoRotate={autoRotate}
                ariaLabel={`Globo com ${located.length} Pólis com membros, em ${countries} países. Use a lista ao lado para navegar.`}
              />
            )}

            {focus && (
              <div role="status" className="absolute left-3 bottom-3 max-w-[16rem] rounded-lg border border-amber-500/30 bg-black/80 backdrop-blur px-3 py-2 pointer-events-none">
                <p className="text-sm font-black text-white truncate">{focus.polis.name}</p>
                <p className="font-mono text-[11px] text-slate-400">
                  {countryName(countryOptions, focus.polis.countryCode)} · {focus.members} {focus.members === 1 ? 'membro' : 'membros'}
                </p>
              </div>
            )}
          </section>

          <aside aria-label="Pólis com membros" className="rounded-xl border border-white/10 bg-white/[0.03] flex flex-col lg:h-[calc(100vh-14rem)]">
            {selected && (
              <div data-tutorial="map-card">
                <PolisCard
                  polis={selected.polis}
                  members={selected.members}
                  countryName={countryName(countryOptions, selected.polis.countryCode)}
                  mine={userData?.polisId === selected.polis.id}
                  approximate={selected.coords?.approximate}
                  onClose={() => setSelectedId(null)}
                />
                <PotDonationPanel
                  key={selected.polis.countryCode}
                  countryCode={selected.polis.countryCode}
                  countryName={countryName(countryOptions, selected.polis.countryCode)}
                  currentBalance={userData?.dracmas ?? 0}
                  ownCountryCode={userData?.countryCode}
                />
              </div>
            )}
            {activity.length > 0 && (
              // Só para teclado/leitor de tela: o canvas é uma imagem, então é o único jeito de quem
              // não enxerga o globo saber que um efeito (desafio, missão concluída...) aconteceu.
              // Quem vê o mapa já percebe isso pelo efeito visual — por isso some da tela.
              <section aria-label="Atividade" className="sr-only">
                <h2>Atividade</h2>
                <ul>
                  {activity.map((a) => (
                    <li key={a.id}>{a.text}</li>
                  ))}
                </ul>
              </section>
            )}
            {showTeams && (
              <section aria-label="Equipes" className="px-4 pt-4">
                <h2 className="pb-2 text-[10px] font-black uppercase tracking-widest text-slate-400">Equipes com clientes</h2>
                <ul className="space-y-1">
                  {legend.map((team) => {
                    const hidden = hiddenTeams.has(team.teamId);
                    return (
                      <li key={team.teamId}>
                        <button
                          type="button"
                          aria-pressed={!hidden}
                          onClick={() => toggleTeam(team.teamId)}
                          className={`w-full flex items-center gap-3 rounded-lg border px-3 py-2 text-left transition-opacity ${hidden ? 'opacity-40 border-transparent' : 'border-white/10'}`}
                        >
                          <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: team.color }} aria-hidden="true" />
                          <span className="min-w-0 flex-1 truncate text-sm font-bold text-white">{team.teamName}</span>
                          <span className="font-mono text-xs text-slate-400">{team.cities} {team.cities === 1 ? 'cidade' : 'cidades'}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
            <h2 className="px-4 pt-4 pb-2 text-[10px] font-black uppercase tracking-widest text-slate-400">Pólis com membros</h2>
            {error && <p role="alert" className="mx-4 mb-2 text-xs text-rose-300">{error}</p>}
            {!loading && located.length === 0 && !error && (
              <p className="px-4 pb-4 text-sm text-slate-500">Nenhuma Pólis com membros ainda.</p>
            )}
            <ul data-tutorial="map-list" className="flex-1 overflow-y-auto px-2 pb-2 space-y-1 max-h-72 lg:max-h-none">
              {located.map((row) => {
                const active = row.polis.id === selectedId;
                return (
                  <li key={row.polis.id}>
                    <button
                      type="button"
                      data-tutorial={row.coords ? 'map-polis-item' : undefined}
                      onClick={() => setSelectedId(row.polis.id)}
                      onMouseEnter={() => setHoveredId(row.polis.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      aria-pressed={active}
                      disabled={!row.coords}
                      className={`w-full flex items-center gap-3 rounded-lg border px-3 py-2 text-left transition-colors disabled:opacity-40 ${
                        active ? 'border-amber-500/50 bg-amber-500/10' : 'border-transparent hover:bg-white/5'
                      }`}
                    >
                      <MapPin className={`w-4 h-4 shrink-0 ${active ? 'text-amber-300' : 'text-slate-500'}`} aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-white">{row.polis.name}</span>
                        <span className="block truncate text-[11px] text-slate-500">
                          {countryName(countryOptions, row.polis.countryCode)}
                          {!row.coords && ' · sem localização'}
                          {row.coords?.approximate && ' · posição aproximada'}
                        </span>
                      </span>
                      <span className="flex items-center gap-1 font-mono text-xs font-bold text-amber-300 tabular-nums">
                        <Users className="w-3.5 h-3.5" aria-hidden="true" /> {row.members}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {anyApproximate && (
              <p className="border-t border-white/5 px-4 py-3 text-[11px] leading-relaxed text-slate-500">
                Pólis sem cidade cadastrada aparecem perto do centro do país. O Conselheiro define a cidade no painel.
              </p>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
