/**
 * Motor de efeitos do mapa: os efeitos são **dados** (pulso, conexão, acendimento) e o estilo de cada um é
 * uma **função pura** de `(efeito, agora)`. O canvas só aplica o estilo; adicionar um efeito novo é um tipo
 * novo + uma função de estilo + um desenhista (`src/components/map/fx/`), sem mexer no laço do globo.
 *
 * Nada aqui conhece o globo, o React ou o Firestore — o motor serve a outras telas (ex.: ligar duas Pólis no
 * ranking). Ver `docs/MAPA_DAS_POLIS.md` §4. Eventos nunca carregam nome de pessoa nem de cliente.
 */

export interface GeoPoint {
  lat: number;
  lng: number;
}

interface EffectBase {
  id: string;
  /** Instante de início (ms desde a época). */
  startedAt: number;
}

/** Algo aconteceu neste ponto (missão concluída): anéis que se abrem e somem. */
export interface PulseEffect extends EffectBase {
  kind: 'pulse';
  at: GeoPoint;
  label?: string;
  color?: string;
}

/**
 * Duas Pólis ligadas por um arco com uma luz que percorre o caminho. Fica **ativa até `endedAt` existir**
 * (ex.: um desafio entre membros, do convite ao fim); ao terminar, apaga em `CONNECTION_CLOSE_MS`.
 */
export interface ConnectionEffect extends EffectBase {
  kind: 'connection';
  from: GeoPoint;
  to: GeoPoint;
  endedAt?: number;
  /** `pending` = convite ainda sem resposta (arco tracejado e mais fraco); `active` = em andamento. */
  state?: 'pending' | 'active';
  fromLabel?: string;
  toLabel?: string;
  color?: string;
  /**
   * `project` = linha permanente entre duas Pólis cujos membros estão num mesmo Projeto (não vem de um duelo):
   * fica enquanto a ligação existir, sem fim nem expiração; `projects` = quantos projetos ligam as duas.
   */
  link?: 'project';
  projects?: number;
  /** Só para `link: 'project'`: instante do último commit de uma das duas Pólis. A luz percorre a linha uma vez a partir daí. */
  pulseAt?: number;
}

/** Um ponto acende na cor de uma equipe (cliente novo). */
export interface IgniteEffect extends EffectBase {
  kind: 'ignite';
  at: GeoPoint;
  color: string;
}

/**
 * Dracmas atravessaram de uma Pólis para outra: um lampejo único que percorre o arco uma vez e some
 * (ao contrário de `connection`, não fica aberto — não há "convite" nem "fim", é um evento instantâneo).
 */
export interface TransferEffect extends EffectBase {
  kind: 'transfer';
  from: GeoPoint;
  to: GeoPoint;
  fromLabel?: string;
  toLabel?: string;
  color?: string;
  /** Faixa de tamanho (1–4), não o valor exato — ver `transferSizeTier` em `TYTO.club-API`
   * (`domain/mapEvents.ts`): o valor exato de uma transferência é dado individual demais pro
   * mapa. Sem a faixa (evento antigo), trata como a menor. */
  sizeTier?: 1 | 2 | 3 | 4;
}

/**
 * Alguém da Pólis fez commit num repositório da org (um efeito por Pólis por push): um sinal curto e
 * seco, em ciano — "código entrou". Mais rápido e mais discreto que o pulso de missão, porque é frequente.
 */
export interface CommitEffect extends EffectBase {
  kind: 'commit';
  at: GeoPoint;
  /** Pólis do autor: as linhas de projeto dessa Pólis acendem a cada commit. */
  polisId?: string;
  label?: string;
  /** Faixa da quantidade de commits do push (1–4), nunca o número exato — ver `commitSizeTier` na API. */
  sizeTier?: 1 | 2 | 3 | 4;
}

/**
 * Pull request aberto (violeta) ou integrado (âmbar) por alguém da Pólis: um farol — feixe de luz que
 * sobe do ponto e um losango que se abre girando. Mais raro e mais "cerimonial" que o commit, de propósito.
 */
export interface PullRequestEffect extends EffectBase {
  kind: 'pullRequest';
  at: GeoPoint;
  label?: string;
  action: 'opened' | 'merged';
}

/**
 * Sinais de um ponto só (uma Pólis), cada um com forma própria — ver `src/components/map/fx/drawSignals.ts`:
 * - `reviewApproved`: selo verde com ✓ (o PR de alguém da Pólis foi aprovado);
 * - `issueClosed`: faíscas (issue resolvida);
 * - `release`: anel grande que se abre devagar (release publicada);
 * - `streak`: chama laranja (sequência de pushes da Pólis);
 * - `ciFailed`: tremor vermelho (CI quebrou); `ciFixed`: treme vermelho e assenta em verde (voltou a passar);
 * - `dracmasIssued`: moedas douradas subindo (Dracmas emitidos; `sizeTier` = faixa do valor, nunca o valor).
 */
export type SignalKind = 'reviewApproved' | 'issueClosed' | 'release' | 'streak' | 'ciFailed' | 'ciFixed' | 'dracmasIssued';

type Signal<K extends SignalKind> = EffectBase & {
  kind: K;
  at: GeoPoint;
  label?: string;
  sizeTier?: 1 | 2 | 3 | 4;
};

export type SignalEffect =
  | Signal<'reviewApproved'>
  | Signal<'issueClosed'>
  | Signal<'release'>
  | Signal<'streak'>
  | Signal<'ciFailed'>
  | Signal<'ciFixed'>
  | Signal<'dracmasIssued'>;

/** Review aprovado entre Pólis diferentes: um arco de luz verde, uma vez, de quem revisou até quem escreveu. */
export interface ReviewLinkEffect extends EffectBase {
  kind: 'reviewLink';
  from: GeoPoint;
  to: GeoPoint;
  fromLabel?: string;
  toLabel?: string;
}

export type MapEffect =
  | PulseEffect
  | ConnectionEffect
  | IgniteEffect
  | TransferEffect
  | CommitEffect
  | PullRequestEffect
  | SignalEffect
  | ReviewLinkEffect;
export type MapEffectKind = MapEffect['kind'];

export const PULSE_MS = 4500;
export const IGNITE_MS = 3500;
export const CONNECTION_FADE_IN_MS = 600;
export const CONNECTION_CLOSE_MS = 900;
export const CONNECTION_SWEEP_MS = 2600;
export const TRANSFER_MS = 2200;
export const COMMIT_MS = 1800;
export const PULL_REQUEST_MS = 5200;
export const REVIEW_LINK_MS = 2800;
/** Duração de cada sinal de ponto. */
export const SIGNAL_MS: Record<SignalKind, number> = {
  reviewApproved: 3200,
  issueClosed: 1700,
  release: 6000,
  streak: 6500,
  ciFailed: 2600,
  ciFixed: 3400,
  dracmasIssued: 3800,
};
/** Teto de efeitos desenhados ao mesmo tempo: o mapa nunca pesa por excesso de eventos. */
export const MAX_ACTIVE_EFFECTS = 24;
/** Segurança: uma conexão sem fim registrado some depois disso (evento perdido não fica para sempre). */
export const CONNECTION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export interface EffectStyle {
  /** 0 → 1 ao longo da vida do efeito (pulso e acendimento); 0 nas conexões. */
  progress: number;
  /** Opacidade geral, 0–1. */
  alpha: number;
  /** Tamanho relativo do efeito, 0–1 (raio do anel, brilho do ponto). */
  scale: number;
  /** Posição da luz ao longo do arco (0 = origem, 1 = destino); só conexões ativas. */
  lightT: number | null;
  /** Arco tracejado (convite ainda pendente). */
  dashed: boolean;
  /** A conexão já terminou e está apagando. */
  closing: boolean;
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export function isExpired(effect: MapEffect, now: number): boolean {
  switch (effect.kind) {
    case 'pulse':
      return now - effect.startedAt >= PULSE_MS;
    case 'ignite':
      return now - effect.startedAt >= IGNITE_MS;
    case 'connection':
      if (effect.link === 'project') return false; // quem decide quando some é a leitura das ligações
      if (effect.endedAt !== undefined) return now - effect.endedAt >= CONNECTION_CLOSE_MS;
      return now - effect.startedAt >= CONNECTION_MAX_AGE_MS;
    case 'transfer':
      return now - effect.startedAt >= TRANSFER_MS;
    case 'commit':
      return now - effect.startedAt >= COMMIT_MS;
    case 'pullRequest':
      return now - effect.startedAt >= PULL_REQUEST_MS;
    case 'reviewLink':
      return now - effect.startedAt >= REVIEW_LINK_MS;
    default:
      return now - effect.startedAt >= SIGNAL_MS[effect.kind];
  }
}

/** Estilo do efeito no instante `now`. Puro: o mesmo `(efeito, agora)` dá sempre o mesmo resultado. */
export function effectStyle(effect: MapEffect, now: number): EffectStyle {
  const age = Math.max(0, now - effect.startedAt);

  switch (effect.kind) {
    case 'pulse': {
      const progress = clamp01(age / PULSE_MS);
      return { progress, alpha: Math.pow(1 - progress, 1.5), scale: progress, lightT: null, dashed: false, closing: false };
    }
    case 'ignite': {
      const progress = clamp01(age / IGNITE_MS);
      // Acende rápido (ease-out) e vai esmaecendo até sobrar só o ponto colorido.
      return { progress, alpha: 1 - progress * 0.75, scale: 1 - Math.pow(1 - clamp01(age / 700), 3), lightT: null, dashed: false, closing: false };
    }
    case 'connection': {
      const pending = effect.state === 'pending';
      const base = effect.link === 'project' ? 0.6 : pending ? 0.55 : 0.9;
      const closing = effect.endedAt !== undefined;
      const fadeIn = clamp01(age / CONNECTION_FADE_IN_MS);

      if (closing) {
        const sinceEnd = now - (effect.endedAt as number);
        return { progress: 0, alpha: base * (1 - clamp01(sinceEnd / CONNECTION_CLOSE_MS)), scale: 1, lightT: null, dashed: pending, closing: true };
      }
      if (effect.link === 'project') {
        // Linha de projeto fica quieta; só a luz de um commit recente a percorre, uma vez.
        const since = effect.pulseAt === undefined ? Infinity : now - effect.pulseAt;
        const lit = since >= 0 && since < CONNECTION_SWEEP_MS;
        return { progress: 0, alpha: base * fadeIn * (lit ? 1.5 : 1), scale: 1, lightT: lit ? since / CONNECTION_SWEEP_MS : null, dashed: false, closing: false };
      }
      return {
        progress: 0,
        alpha: base * fadeIn,
        scale: 1,
        lightT: pending ? null : (age % CONNECTION_SWEEP_MS) / CONNECTION_SWEEP_MS,
        dashed: pending,
        closing: false,
      };
    }
    case 'transfer': {
      const progress = clamp01(age / TRANSFER_MS);
      // Entra rápido, atravessa o arco uma vez só, some no fim — nunca fica "aberto" como a conexão.
      const fadeIn = clamp01(age / (TRANSFER_MS * 0.15));
      const fadeOut = 1 - clamp01((progress - 0.7) / 0.3);
      return { progress, alpha: Math.min(fadeIn, fadeOut), scale: 1, lightT: progress, dashed: false, closing: false };
    }
    case 'commit': {
      const progress = clamp01(age / COMMIT_MS);
      // Abre rápido (ease-out) e some linear: um "tique", não uma onda.
      return { progress, alpha: 1 - progress, scale: 1 - Math.pow(1 - progress, 3), lightT: null, dashed: false, closing: false };
    }
    case 'pullRequest': {
      const progress = clamp01(age / PULL_REQUEST_MS);
      // O feixe sobe no primeiro quarto e fica; tudo esmaece no último terço.
      const fadeOut = 1 - clamp01((progress - 0.65) / 0.35);
      return { progress, alpha: Math.min(clamp01(age / 250), fadeOut), scale: 1 - Math.pow(1 - clamp01(progress / 0.25), 2), lightT: null, dashed: false, closing: false };
    }
    case 'reviewLink': {
      const progress = clamp01(age / REVIEW_LINK_MS);
      const fadeOut = 1 - clamp01((progress - 0.7) / 0.3);
      return { progress, alpha: Math.min(clamp01(age / 300), fadeOut), scale: 1, lightT: progress, dashed: false, closing: false };
    }
    default: {
      // Sinais de ponto: entram rápido, crescem com ease-out e somem no último terço. A forma de cada um
      // vem das funções abaixo (`shakeOffset`, `sparkRays`, `coinRise`, `flameFlicker`, `ciGreenMix`).
      const progress = clamp01(age / SIGNAL_MS[effect.kind]);
      const fadeOut = 1 - clamp01((progress - 0.65) / 0.35);
      return { progress, alpha: Math.min(clamp01(age / 150), fadeOut), scale: 1 - Math.pow(1 - progress, 3), lightT: null, dashed: false, closing: false };
    }
  }
}

// -- Formas dos sinais (puras, testadas; o desenhista só aplica) --------------------------------

/** Tremor do CI: deslocamento horizontal relativo (−1…1) que morre até ~60% da vida. */
export function shakeOffset(progress: number): number {
  const p = clamp01(progress);
  if (p >= 0.6) return 0;
  const decay = Math.pow(1 - p / 0.6, 1.5);
  return Math.sin(p * Math.PI * 2 * 9) * decay;
}

/** CI consertado: 0 = vermelho, 1 = verde. Vira entre 40% e 70% da vida (depois do tremor). */
export function ciGreenMix(progress: number): number {
  return clamp01((clamp01(progress) - 0.4) / 0.3);
}

/** Faíscas: `count` raios saindo do ponto. `inner`/`outer` em fração do alcance (0–1). */
export function sparkRays(progress: number, count = 8): Array<{ angle: number; inner: number; outer: number }> {
  const p = clamp01(progress);
  const travel = 1 - Math.pow(1 - p, 2);
  const length = 0.35 * (1 - p);
  return Array.from({ length: count }, (_, i) => ({
    angle: (i / count) * Math.PI * 2 + (i % 2) * 0.2,
    inner: travel,
    outer: Math.min(1.2, travel + length),
  }));
}

/**
 * Moedas subindo: 2 + faixa moedas, em ondas. `rise` 0–1 (fração da altura), `alpha` 0–1, `x` deslocamento
 * lateral (−1…1) e `spin` (0–1, largura aparente da moeda girando).
 */
export function coinRise(progress: number, sizeTier: 1 | 2 | 3 | 4 = 1): Array<{ rise: number; alpha: number; x: number; spin: number }> {
  const count = 2 + sizeTier;
  const p = clamp01(progress);
  return Array.from({ length: count }, (_, i) => {
    const start = (i / count) * 0.45;
    const local = clamp01((p - start) / 0.55);
    return {
      rise: 1 - Math.pow(1 - local, 2),
      alpha: local <= 0 ? 0 : local < 0.15 ? local / 0.15 : 1 - clamp01((local - 0.6) / 0.4),
      x: ((i % 3) - 1) * 0.45 + Math.sin(i * 1.7) * 0.15,
      spin: Math.abs(Math.cos(local * Math.PI * 3 + i)),
    };
  });
}

/** Chama: tremulação determinística (0.75–1) — o mesmo `progress` dá sempre a mesma altura. */
export function flameFlicker(progress: number): number {
  const p = clamp01(progress) * Math.PI * 2;
  return 0.875 + 0.125 * Math.sin(p * 11) * Math.cos(p * 7);
}

/**
 * Efeitos que valem agora: descarta os que expiraram e, passando do teto, fica com os mais recentes.
 * Conexões em andamento têm prioridade sobre pulsos (a conexão é o que "dura"); commits, que são os mais
 * frequentes, ficam por último — uma rajada de pushes nunca apaga uma missão ou um PR.
 */
export function activeEffects(effects: MapEffect[], now: number, cap = MAX_ACTIVE_EFFECTS): MapEffect[] {
  const live = effects.filter((effect) => effect.startedAt <= now + 1000 && !isExpired(effect, now));
  if (live.length <= cap) return live;
  const newestFirst = (a: MapEffect, b: MapEffect) => b.startedAt - a.startedAt;
  const connections = live.filter((effect) => effect.kind === 'connection').sort(newestFirst);
  const commits = live.filter((effect) => effect.kind === 'commit').sort(newestFirst);
  const others = live.filter((effect) => effect.kind !== 'connection' && effect.kind !== 'commit').sort(newestFirst);
  return [...connections, ...others, ...commits].slice(0, cap);
}

// -- Leitura dos documentos (map_pulses / map_connections / map_transfers / map_code_events) --------------------------------------

function toMillis(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value && typeof value === 'object') {
    const v = value as { toMillis?: () => number; seconds?: number; _seconds?: number };
    if (typeof v.toMillis === 'function') return v.toMillis();
    const seconds = v.seconds ?? v._seconds;
    if (typeof seconds === 'number') return seconds * 1000;
  }
  return null;
}

function toPoint(value: unknown): GeoPoint | null {
  if (!value || typeof value !== 'object') return null;
  const { lat, lng } = value as { lat?: unknown; lng?: unknown };
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim().slice(0, 80) : undefined);

/** `map_pulses/{id}` → pulso. Documento malformado vira `null` (o mapa ignora em vez de quebrar). */
export function pulseFromDoc(id: string, data: Record<string, unknown>): PulseEffect | null {
  const at = toPoint(data.at);
  const startedAt = toMillis(data.startedAt);
  if (!at || startedAt === null) return null;
  return { kind: 'pulse', id, at, startedAt, label: text(data.cityName) };
}

/** `map_connections/{id}` → conexão. `state: 'ended'` (ou `endedAt`) fecha a conexão. */
export function connectionFromDoc(id: string, data: Record<string, unknown>): ConnectionEffect | null {
  const from = toPoint(data.from);
  const to = toPoint(data.to);
  const startedAt = toMillis(data.startedAt);
  if (!from || !to || startedAt === null) return null;

  const endedFromField = toMillis(data.endedAt);
  const ended = data.state === 'ended' || endedFromField !== null;
  return {
    kind: 'connection',
    id,
    from,
    to,
    startedAt,
    ...(ended ? { endedAt: endedFromField ?? startedAt } : {}),
    state: data.state === 'pending' ? 'pending' : 'active',
    fromLabel: text(data.fromCity),
    toLabel: text(data.toCity),
  };
}

/**
 * `map_transfers/{id}` → efeito. Ao contrário de `connectionFromDoc`, o documento não traz lat/lng: só
 * `fromPolisId`/`toPolisId`. Quem resolve a coordenada é `resolvePolis` — no site, a lista de Pólis que a
 * tela já tem assinada (`usePolisList`), sem nenhuma leitura nova ao servidor. Pólis desconhecida/sem
 * posição (ou origem == destino) e o documento é ignorado, como os demais leitores desta família.
 */
export function transferFromDoc(
  id: string,
  data: Record<string, unknown>,
  resolvePolis: (polisId: string) => { point: GeoPoint; cityName?: string } | null
): TransferEffect | null {
  const startedAt = toMillis(data.startedAt);
  const fromPolisId = typeof data.fromPolisId === 'string' ? data.fromPolisId : null;
  const toPolisId = typeof data.toPolisId === 'string' ? data.toPolisId : null;
  if (startedAt === null || !fromPolisId || !toPolisId || fromPolisId === toPolisId) return null;

  const from = resolvePolis(fromPolisId);
  const to = resolvePolis(toPolisId);
  if (!from || !to) return null;

  const rawTier = data.sizeTier;
  const sizeTier = rawTier === 1 || rawTier === 2 || rawTier === 3 || rawTier === 4 ? rawTier : 1;

  return {
    kind: 'transfer',
    id,
    from: from.point,
    to: to.point,
    startedAt,
    fromLabel: text(from.cityName),
    toLabel: text(to.cityName),
    sizeTier,
  };
}

/**
 * `map_code_events/{id}` → commit ou pull request. Como `map_transfers`, o documento só traz `polisId` (nunca
 * login, repositório nem mensagem); a posição vem de `resolvePolis`, sem leitura nova.
 */
export function codeEventFromDoc(
  id: string,
  data: Record<string, unknown>,
  resolvePolis: (polisId: string) => { point: GeoPoint; cityName?: string } | null
): CommitEffect | PullRequestEffect | SignalEffect | ReviewLinkEffect | null {
  const startedAt = toMillis(data.startedAt);
  const polisId = typeof data.polisId === 'string' ? data.polisId : null;
  if (startedAt === null || !polisId) return null;
  const polis = resolvePolis(polisId);
  if (!polis) return null;
  const base = { id, at: polis.point, startedAt, label: text(polis.cityName) };

  if (data.kind === 'commit') {
    const raw = data.sizeTier;
    const sizeTier = raw === 1 || raw === 2 || raw === 3 || raw === 4 ? raw : 1;
    return { kind: 'commit', ...base, polisId, sizeTier };
  }
  if (data.kind === 'pull_request') {
    if (data.action !== 'opened' && data.action !== 'merged') return null;
    return { kind: 'pullRequest', ...base, action: data.action };
  }
  if (data.kind === 'review_link') {
    const from = typeof data.fromPolisId === 'string' ? resolvePolis(data.fromPolisId) : null;
    const to = typeof data.toPolisId === 'string' ? resolvePolis(data.toPolisId) : null;
    if (!from || !to || data.fromPolisId === data.toPolisId) return null;
    return { kind: 'reviewLink', id, startedAt, from: from.point, to: to.point, fromLabel: text(from.cityName), toLabel: text(to.cityName) };
  }
  const signal = typeof data.kind === 'string' ? CODE_SIGNAL_KINDS[data.kind] : undefined;
  return signal ? ({ kind: signal, ...base } as SignalEffect) : null;
}

/** Tipos gravados pela API (`map_code_events.kind`) → sinal no mapa. */
const CODE_SIGNAL_KINDS: Record<string, SignalKind> = {
  review_approved: 'reviewApproved',
  issue_closed: 'issueClosed',
  release: 'release',
  streak: 'streak',
  ci_failed: 'ciFailed',
  ci_fixed: 'ciFixed',
};

/** `map_emissions/{id}` → moedas subindo da Pólis. Só `polisId` e faixa do valor (nunca o valor). */
export function emissionFromDoc(
  id: string,
  data: Record<string, unknown>,
  resolvePolis: (polisId: string) => { point: GeoPoint; cityName?: string } | null
): SignalEffect | null {
  const startedAt = toMillis(data.startedAt);
  if (startedAt === null || data.kind !== 'dracmas_issued' || typeof data.polisId !== 'string') return null;
  const polis = resolvePolis(data.polisId);
  if (!polis) return null;
  const raw = data.sizeTier;
  const sizeTier = raw === 1 || raw === 2 || raw === 3 || raw === 4 ? raw : 1;
  return { kind: 'dracmasIssued', id, at: polis.point, startedAt, label: text(polis.cityName), sizeTier };
}

/** Espessura do traço (px) conforme a faixa de tamanho — quanto maior a transferência, mais grosso o sinal. */
export function transferLineWidth(sizeTier: 1 | 2 | 3 | 4 | undefined): number {
  switch (sizeTier) {
    case 4:
      return 3.5;
    case 3:
      return 2.6;
    case 2:
      return 1.8;
    default:
      return 1;
  }
}

/** Frase para a lista de atividade (o globo não é o único jeito de saber o que está acontecendo). */
export function describeEffect(effect: MapEffect): string | null {
  switch (effect.kind) {
    case 'pulse':
      return effect.label ? `Missão concluída em ${effect.label}` : 'Missão concluída';
    case 'connection': {
      if (effect.endedAt !== undefined || effect.link === 'project') return null;
      const route = effect.fromLabel && effect.toLabel ? `${effect.fromLabel} e ${effect.toLabel}` : 'duas Pólis';
      return effect.state === 'pending' ? `Desafio enviado entre ${route}` : `Desafio em andamento entre ${route}`;
    }
    case 'transfer': {
      const route = effect.fromLabel && effect.toLabel ? `${effect.fromLabel} e ${effect.toLabel}` : 'duas Pólis';
      return `Dracmas enviados entre ${route}`;
    }
    case 'commit': {
      const what = (effect.sizeTier ?? 1) > 1 ? 'Commits' : 'Commit';
      return effect.label ? `${what} em ${effect.label}` : `${what} numa Pólis`;
    }
    case 'pullRequest': {
      const what = effect.action === 'merged' ? 'Pull request integrado' : 'Pull request aberto';
      return effect.label ? `${what} em ${effect.label}` : `${what} numa Pólis`;
    }
    case 'reviewLink': {
      const route = effect.fromLabel && effect.toLabel ? `de ${effect.fromLabel} para ${effect.toLabel}` : 'entre duas Pólis';
      return `Review aprovado ${route}`;
    }
    case 'ignite':
      return null;
    default: {
      const where = effect.label ? `em ${effect.label}` : 'numa Pólis';
      return `${SIGNAL_TEXT[effect.kind]} ${where}`;
    }
  }
}

const SIGNAL_TEXT: Record<SignalKind, string> = {
  reviewApproved: 'Pull request aprovado',
  issueClosed: 'Issue resolvida',
  release: 'Release publicada',
  streak: 'Sequência de commits',
  ciFailed: 'CI quebrou',
  ciFixed: 'CI voltou a passar',
  dracmasIssued: 'Dracmas emitidos',
};

/** `#0af` / `#00aaff` → "0, 170, 255" (para `rgba(...)`). Cor inválida cai no `fallback`. */
export function rgbTriplet(color: string | undefined, fallback = '255, 190, 40'): string {
  if (!color) return fallback;
  const hex = color.trim().replace(/^#/, '');
  const full = hex.length === 3 ? hex.replace(/./g, (c) => c + c) : hex;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return fallback;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)).join(', ');
}

/** Ligação entre duas Pólis por projeto em comum, como devolve `GET /api/polis/project-links`. */
export interface PolisLinkData {
  a: string;
  b: string;
  projects: number;
  members: number;
  /** Cor (`#rrggbb`) do projeto da ligação; sem ela, a linha usa o ciano padrão. */
  color?: string;
}

/** Aceita só `#rrggbb`: o resto (vindo do documento) é ignorado. */
export function validLinkColor(value: unknown): string | undefined {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value.toLowerCase() : undefined;
}

/** Lê `links` do documento `map_project_links/current` sem confiar nele: só pares com ids e contagens válidos. */
export function parsePolisLinks(raw: unknown): PolisLinkData[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    const { a, b, projects, members, color } = (item ?? {}) as Record<string, unknown>;
    if (typeof a !== 'string' || typeof b !== 'string' || typeof projects !== 'number' || typeof members !== 'number') return [];
    const linkColor = validLinkColor(color);
    return [{ a, b, projects, members, ...(linkColor ? { color: linkColor } : {}) }];
  });
}

const latestOf = (x?: number, y?: number) => (x === undefined ? y : y === undefined ? x : Math.max(x, y));

/** Quantas linhas de projeto o globo desenha (as mais fortes): o resto da lista fica no teto de efeitos. */
export const MAX_PROJECT_LINKS = 12;
export const PROJECT_LINK_COLOR = '#22d3ee';

/**
 * Ligações por projeto → linhas permanentes do globo. `resolvePolis` devolve a posição da Pólis (ou `null`: sem
 * coordenada não há linha). As mais fortes (mais projetos, depois mais membros) entram primeiro.
 */
export function projectLinkEffects(
  links: PolisLinkData[],
  resolvePolis: (polisId: string) => { point: GeoPoint; cityName?: string } | null,
  startedAt: number,
  /** Instante do último commit por Pólis (`lastCommitByPolis`); sem ele a linha nunca pulsa. */
  lastCommit: ReadonlyMap<string, number> = new Map(),
): ConnectionEffect[] {
  const effects: ConnectionEffect[] = [];
  const ranked = [...links].sort((x, y) => y.projects - x.projects || y.members - x.members || x.a.localeCompare(y.a) || x.b.localeCompare(y.b));
  for (const link of ranked) {
    if (effects.length >= MAX_PROJECT_LINKS) break;
    const from = resolvePolis(link.a);
    const to = resolvePolis(link.b);
    if (!from || !to) continue;
    effects.push({
      kind: 'connection',
      id: `project_${link.a}_${link.b}`,
      from: from.point,
      to: to.point,
      startedAt,
      state: 'active',
      fromLabel: from.cityName,
      toLabel: to.cityName,
      color: validLinkColor(link.color) ?? PROJECT_LINK_COLOR,
      link: 'project',
      projects: link.projects,
      pulseAt: latestOf(lastCommit.get(link.a), lastCommit.get(link.b)),
    });
  }
  return effects;
}

/** Último commit por Pólis, a partir dos eventos de código já lidos. */
export function lastCommitByPolis(events: MapEffect[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const e of events) {
    if (e.kind !== 'commit' || !e.polisId) continue;
    if (e.startedAt > (out.get(e.polisId) ?? -Infinity)) out.set(e.polisId, e.startedAt);
  }
  return out;
}
