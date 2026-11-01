import { DEFAULT_PACK_ID, getPack } from './packs';
import { INTERFACE_SOUNDS, isSoundAllowed, parseMutedSounds } from './rules';
import type { FileSound, SoundName, SoundPack } from './types';

export { INTERFACE_SOUNDS };

const STORAGE_KEY = 'tyto:sound';

export interface SoundSettings {
  /** Interruptor geral. Desligado por padrão: som automático só com consentimento. */
  enabled: boolean;
  /** Volume mestre, 0–1. */
  volume: number;
  /** Cliques e hover em botões/links, e abrir/fechar painéis. Os sons de evento (sucesso, erro…) seguem `enabled`. */
  interfaceSounds: boolean;
  /** Sons silenciados um a um, além do interruptor geral e do grupo de interface. */
  mutedSounds: SoundName[];
  packId: string;
}

export const DEFAULT_SETTINGS: SoundSettings = { enabled: false, volume: 0.6, interfaceSounds: true, mutedSounds: [], packId: DEFAULT_PACK_ID };

function load(): SoundSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<SoundSettings>;
    return {
      enabled: parsed.enabled === true,
      volume: typeof parsed.volume === 'number' ? Math.min(1, Math.max(0, parsed.volume)) : DEFAULT_SETTINGS.volume,
      interfaceSounds: parsed.interfaceSounds !== false,
      mutedSounds: parseMutedSounds(parsed.mutedSounds),
      packId: typeof parsed.packId === 'string' ? parsed.packId : DEFAULT_SETTINGS.packId,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

type Listener = () => void;

/**
 * Motor de sons (singleton). Cria o AudioContext só no primeiro som — depois de um gesto do
 * usuário, que é quando o navegador permite — e nunca toca com o interruptor desligado.
 */
class SoundManager {
  private settings: SoundSettings = typeof window === 'undefined' ? { ...DEFAULT_SETTINGS } : load();
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private listeners = new Set<Listener>();
  private lastPlayed = new Map<SoundName, number>();
  private buffers = new Map<string, Promise<AudioBuffer | null>>();
  /** Intervalo mínimo entre dois sons iguais (ms) — evita rajadas ao varrer o mouse pela tela. */
  private static MIN_GAP: Partial<Record<SoundName, number>> = { hover: 70, click: 40, open: 120, close: 120, notify: 400, type: 28 };

  getSettings(): SoundSettings {
    return this.settings;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  update(patch: Partial<SoundSettings>): void {
    this.settings = { ...this.settings, ...patch };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // localStorage indisponível: a preferência vale só nesta sessão.
    }
    if (this.master) this.master.gain.value = this.settings.volume;
    this.listeners.forEach((listener) => listener());
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.settings.volume;
      const limiter = this.ctx.createDynamicsCompressor();
      this.master.connect(limiter).connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  /**
   * Toca um som. `force` ignora o interruptor — usado só pelos botões de pré-visualização em
   * Configurações, que são um clique explícito do usuário para ouvir.
   */
  play(name: SoundName, options: { force?: boolean } = {}): void {
    const { packId } = this.settings;
    if (!options.force && !isSoundAllowed(this.settings, name)) return;

    const now = performance.now();
    const gap = SoundManager.MIN_GAP[name] ?? 0;
    if (!options.force && now - (this.lastPlayed.get(name) ?? -Infinity) < gap) return;
    this.lastPlayed.set(name, now);

    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;

    try {
      const definition = getPack(packId).sounds[name];
      if (typeof definition === 'function') definition(ctx, this.master, ctx.currentTime + 0.005);
      else void this.playFile(ctx, this.master, definition);
    } catch (error) {
      console.warn('[sons] não foi possível tocar', name, error);
    }
  }

  private async playFile(ctx: AudioContext, out: AudioNode, sound: FileSound): Promise<void> {
    let pending = this.buffers.get(sound.url);
    if (!pending) {
      pending = fetch(sound.url)
        .then((response) => response.arrayBuffer())
        .then((data) => ctx.decodeAudioData(data))
        .catch(() => null);
      this.buffers.set(sound.url, pending);
    }
    const buffer = await pending;
    if (!buffer) return;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = sound.gain ?? 1;
    src.connect(gain).connect(out);
    src.start();
  }

  get pack(): SoundPack {
    return getPack(this.settings.packId);
  }
}

export const soundManager = new SoundManager();
export const playSound = (name: SoundName): void => soundManager.play(name);
