import { useEffect, useMemo, useRef } from 'react';
import { drawEffect, type FxView } from './fx';
import { igniteEffects, pieSegments, type MapClient, type TeamCity, type TerritoryBlob } from '../../utils/mapTeams';
import { activeEffects, type GeoPoint, type MapEffect } from '../../utils/mapFx';
import { arcPoints, hitTest, landDots, project, rotate, shortestLngDelta, toVec, type ScreenPoint } from '../../utils/globe';

export interface GlobeMarker {
  id: string;
  lat: number;
  lng: number;
  /** Tamanho relativo do ponto (0–1), pelo número de membros. */
  weight: number;
}

interface PolisGlobeProps {
  markers: GlobeMarker[];
  selectedId: string | null;
  hoveredId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  /** Rótulo lido por leitores de tela (o canvas é uma imagem; a lista ao lado é o caminho por teclado). */
  ariaLabel: string;
  /** Efeitos vivos (pulsos, conexões…); o motor decide o que ainda cabe na tela. */
  effects?: MapEffect[];
  /** Camada de equipes: cidades com clientes, cada uma com as equipes presentes (ponto repartido por cor). */
  teamCities?: TeamCity[];
  /** Mancha de território por equipe, por baixo do ponto repartido — mais forte quanto mais cidades
   * próximas a mesma equipe tiver clientes (ver `territoryBlobs`). */
  territory?: TerritoryBlob[];
  /** Clientes divulgados: os recém-registrados acendem o ponto na cor da equipe (efeito `ignite`). */
  clients?: MapClient[];
  /** Cores de equipe escolhidas pelos líderes (`project_stats.mapColor`), por teamId/projectId. */
  teamColors?: Readonly<Record<string, string>>;
  /** Pares de índices em `markers` — Pólis do mesmo reino (Colônia junto da Metrópole), ligadas por
   * uma linha estática (ver `reinoEdges`, `src/utils/globe.ts`). */
  reinoEdges?: Array<[number, number]>;
  /** Giro lento automático (padrão: ligado). Desligado, o globo só se move por arrasto, inércia ou clique. */
  autoRotate?: boolean;
}

const AMBER = '255, 190, 40';
const CYAN = '120, 220, 255';
const REINO_LINE = '245, 196, 92';
const ZOOM_MIN = 0.7;
const ZOOM_MAX = 4;

/**
 * Globo de pontos (canvas 2D, sem biblioteca): continentes pontilhados, Pólis como pontos que pulsam.
 * Arrastar gira; solto, gira devagar sozinho (a menos que `autoRotate` seja falso ou com `prefers-reduced-motion`); clicar numa Pólis
 * centraliza nela.
 */
export default function PolisGlobe({ markers, selectedId, hoveredId, onHover, onSelect, ariaLabel, effects = [], teamCities, territory, clients, teamColors, reinoEdges, autoRotate = true }: PolisGlobeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dots = useMemo(() => landDots(1.5), []);
  const vectors = useMemo(() => markers.map((m) => toVec(m.lat, m.lng)), [markers]);

  // Estado de animação fora do React: o laço de desenho lê daqui sem re-renderizar.
  const state = useRef({
    lat: 12,
    lng: -40,
    velocity: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    moved: 0,
    fly: null as null | { fromLat: number; fromLng: number; toLat: number; toLng: number; start: number },
    screen: [] as ScreenPoint[],
    zoom: 1,
    pointers: new Map<number, { x: number; y: number }>(),
    pinch: null as null | { distance: number; zoom: number },
  });
  const live = useRef({ markers, selectedId, hoveredId, vectors, effects, teamCities, territory, clients, teamColors, reinoEdges, autoRotate });

  useEffect(() => {
    live.current = { markers, selectedId, hoveredId, vectors, effects, teamCities, territory, clients, teamColors, reinoEdges, autoRotate };
  }, [markers, selectedId, hoveredId, vectors, effects, teamCities, territory, clients, teamColors, reinoEdges, autoRotate]);

  // Centraliza na Pólis selecionada.
  useEffect(() => {
    const target = markers.find((m) => m.id === selectedId);
    if (!target) return;
    const s = state.current;
    s.fly = { fromLat: s.lat, fromLng: s.lng, toLat: Math.max(-70, Math.min(70, target.lat)), toLng: target.lng, start: performance.now() };
  }, [selectedId, markers]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const draw = (now: number) => {
      const s = state.current;
      const { markers: ms, selectedId: sel, hoveredId: hov, vectors: vs, effects: fx, teamCities: teams, territory: manchas, clients: teamClients, teamColors: cores, reinoEdges: ligacoes, autoRotate: girar } = live.current;

      // Movimento: voo até a Pólis > arrasto > giro lento.
      if (s.fly) {
        const t = Math.min(1, (now - s.fly.start) / (reduced ? 1 : 900));
        const ease = 1 - Math.pow(1 - t, 3);
        s.lat = s.fly.fromLat + (s.fly.toLat - s.fly.fromLat) * ease;
        s.lng = s.fly.fromLng + shortestLngDelta(s.fly.fromLng, s.fly.toLng) * ease;
        if (t >= 1) s.fly = null;
      } else if (!s.dragging) {
        if (Math.abs(s.velocity) > 0.001) {
          s.lng += s.velocity;
          s.velocity *= 0.95;
        } else if (!reduced && !sel && girar) {
          s.lng += 0.06;
        }
      }
      s.lng = ((((s.lng + 180) % 360) + 360) % 360) - 180;

      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.min(width, height) * 0.42 * s.zoom;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Brilho de atmosfera e contorno.
      const glow = ctx.createRadialGradient(cx, cy, radius * 0.9, cx, cy, radius * 1.25);
      glow.addColorStop(0, `rgba(${CYAN}, 0.10)`);
      glow.addColorStop(1, `rgba(${CYAN}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(${CYAN}, 0.35)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(${CYAN}, 0.12)`;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.06, 0, Math.PI * 2);
      ctx.stroke();

      // Continentes: hemisfério da frente nítido; o de trás, só um fantasma (efeito de "vidro").
      for (let i = 0; i < dots.length; i += 3) {
        const v = rotate({ x: dots[i], y: dots[i + 1], z: dots[i + 2] }, s.lat, s.lng);
        const x = cx + v.x * radius;
        const y = cy - v.y * radius;
        if (v.z > 0) {
          ctx.fillStyle = `rgba(255, 255, 255, ${0.25 + v.z * 0.6})`;
          ctx.fillRect(x - 0.7, y - 0.7, 1.4, 1.4);
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
          ctx.fillRect(x - 0.5, y - 0.5, 1, 1);
        }
      }

      // Pólis.
      const screen: ScreenPoint[] = vs.map((v) => project(rotate(v, s.lat, s.lng), cx, cy, radius));
      s.screen = screen;

      // Reino: linha dourada estática ligando cada Pólis às duas mais próximas do mesmo reino
      // (Colônia junto da Metrópole) — ver `reinoEdges`, globe.ts.
      if (ligacoes && ligacoes.length > 0) {
        ctx.strokeStyle = `rgba(${REINO_LINE}, 0.3)`;
        ctx.lineWidth = 1;
        for (const [ia, ib] of ligacoes) {
          const va = vs[ia];
          const vb = vs[ib];
          if (!va || !vb) continue;
          const arc = arcPoints(va, vb, 24, 0.08).map((v) => project(rotate(v, s.lat, s.lng), cx, cy, radius));
          ctx.beginPath();
          arc.forEach((p, i) => {
            if (p.z <= 0) return;
            if (i === 0 || arc[i - 1]?.z <= 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          ctx.stroke();
        }
      }

      const pulse = reduced ? 0.5 : (Math.sin(now / 450) + 1) / 2;
      screen.forEach((p, index) => {
        const marker = ms[index];
        if (!marker) return;
        const active = marker.id === sel || marker.id === hov;
        const size = 2.6 + marker.weight * 3.4;
        if (p.z <= 0) {
          ctx.fillStyle = `rgba(${AMBER}, 0.12)`;
          ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
          return;
        }
        const fade = Math.min(1, 0.4 + p.z);
        ctx.strokeStyle = `rgba(${AMBER}, ${(0.5 - pulse * 0.4) * fade})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, size + 3 + pulse * 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `rgba(${active ? '255, 255, 255' : AMBER}, ${fade})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, active ? size + 1.5 : size, 0, Math.PI * 2);
        ctx.fill();
        if (active) {
          ctx.strokeStyle = `rgba(${AMBER}, 0.9)`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, size + 7, 0, Math.PI * 2);
          ctx.stroke();
        }
      });

      // Território: mancha de cor por baixo do disco, mais forte quanto mais clientes da mesma equipe
      // houver por perto. `lighter` mistura as cores onde equipes diferentes se sobrepõem, em vez de
      // uma cobrir a outra — é o "disputam a região" que o ponto repartido sozinho não mostra.
      if (manchas && manchas.length > 0) {
        const compositeOriginal = ctx.globalCompositeOperation;
        ctx.globalCompositeOperation = 'lighter';
        for (const mancha of manchas) {
          const p = project(rotate(toVec(mancha.lat, mancha.lng), s.lat, s.lng), cx, cy, radius);
          if (p.z <= 0 || mancha.intensity <= 0.02) continue;
          const fade = Math.min(1, 0.4 + p.z);
          const raio = radius * (0.055 + mancha.intensity * 0.09);
          const gradiente = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, raio);
          const alpha = mancha.intensity * 0.55 * fade;
          gradiente.addColorStop(0, `${mancha.color}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`);
          gradiente.addColorStop(1, `${mancha.color}00`);
          ctx.fillStyle = gradiente;
          ctx.beginPath();
          ctx.arc(p.x, p.y, raio, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalCompositeOperation = compositeOriginal;
      }

      // Camada de equipes: cada cidade com clientes é um disco repartido entre as cores das equipes.
      // Menor que o ponto padrão das Pólis (2.6–6 de raio) — o cliente é um dado "por baixo" do
      // membro, nunca deve competir visualmente com a marcação principal do globo.
      if (teams) {
        for (const city of teams) {
          const p = project(rotate(toVec(city.lat, city.lng), s.lat, s.lng), cx, cy, radius);
          if (p.z <= 0) continue;
          const fade = Math.min(1, 0.4 + p.z);
          const r = 4;
          ctx.globalAlpha = fade;
          const segments = pieSegments(city.teams);
          for (const seg of segments) {
            ctx.fillStyle = seg.color;
            ctx.beginPath();
            if (segments.length > 1) ctx.moveTo(p.x, p.y);
            ctx.arc(p.x, p.y, r, seg.start, seg.end);
            ctx.closePath();
            ctx.fill();
          }
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }

      // Efeitos (pulsos, conexões): por cima dos pontos.
      const wallNow = Date.now();
      const ignites = teamClients ? igniteEffects(teamClients, wallNow, cores) : [];
      const all = ignites.length > 0 ? [...fx, ...ignites] : fx;
      if (all.length > 0) {
        const geo = (g: GeoPoint) => project(rotate(toVec(g.lat, g.lng), s.lat, s.lng), cx, cy, radius);
        const view: FxView = {
          radius,
          reducedMotion: reduced,
          project: geo,
          arc: (a, b) => arcPoints(toVec(a.lat, a.lng), toVec(b.lat, b.lng), 28, 0.18).map((p) => project(rotate(p, s.lat, s.lng), cx, cy, radius)),
        };
        for (const effect of activeEffects(all, wallNow)) drawEffect(ctx, effect, wallNow, view);
      }

      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [dots]);

  const local = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={ariaLabel}
      className="w-full h-full touch-none select-none cursor-grab active:cursor-grabbing"
      onPointerDown={(event) => {
        const s = state.current;
        const p = local(event);
        s.pointers.set(event.pointerId, p);
        event.currentTarget.setPointerCapture(event.pointerId);
        if (s.pointers.size >= 2) {
          s.dragging = false;
          const [a, b] = [...s.pointers.values()];
          s.pinch = { distance: Math.hypot(a.x - b.x, a.y - b.y), zoom: s.zoom };
          return;
        }
        s.dragging = true;
        s.moved = 0;
        s.lastX = p.x;
        s.lastY = p.y;
        s.velocity = 0;
        s.fly = null;
      }}
      onPointerMove={(event) => {
        const s = state.current;
        const p = local(event);
        if (s.pointers.has(event.pointerId)) s.pointers.set(event.pointerId, p);
        if (s.pointers.size >= 2 && s.pinch) {
          const [a, b] = [...s.pointers.values()];
          const distance = Math.hypot(a.x - b.x, a.y - b.y);
          if (s.pinch.distance > 0) {
            s.zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, (s.pinch.zoom * distance) / s.pinch.distance));
          }
          return;
        }
        if (s.dragging) {
          const dx = p.x - s.lastX;
          const dy = p.y - s.lastY;
          s.moved += Math.abs(dx) + Math.abs(dy);
          s.lng -= dx * 0.35;
          s.lat = Math.max(-80, Math.min(80, s.lat + dy * 0.35));
          s.velocity = -dx * 0.05;
          s.lastX = p.x;
          s.lastY = p.y;
          return;
        }
        const index = hitTest(s.screen, p.x, p.y, 14);
        const id = index >= 0 ? (live.current.markers[index]?.id ?? null) : null;
        if (id !== live.current.hoveredId) onHover(id);
      }}
      onPointerUp={(event) => {
        const s = state.current;
        const wasPinching = s.pointers.size >= 2;
        s.pointers.delete(event.pointerId);
        if (s.pointers.size < 2) s.pinch = null;
        if (s.pointers.size === 0) {
          s.dragging = false;
          if (!wasPinching && s.moved < 5) {
            const p = local(event);
            const index = hitTest(s.screen, p.x, p.y, 16);
            const marker = index >= 0 ? live.current.markers[index] : undefined;
            if (marker) onSelect(marker.id);
          }
        }
      }}
      onPointerCancel={(event) => {
        const s = state.current;
        s.pointers.delete(event.pointerId);
        if (s.pointers.size < 2) s.pinch = null;
        if (s.pointers.size === 0) s.dragging = false;
      }}
      onPointerLeave={() => onHover(null)}
      onWheel={(event) => {
        state.current.zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, state.current.zoom - event.deltaY * 0.001));
      }}
    />
  );
}
