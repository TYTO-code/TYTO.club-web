/** Blocos de síntese (Web Audio) usados pelos pacotes de sons. Tudo é gerado em código: sem arquivos. */

export type Wave = OscillatorType;

interface ToneOptions {
  type?: Wave;
  from: number;
  to?: number;
  start?: number;
  dur: number;
  gain?: number;
  attack?: number;
  /** Frequência de corte do passa-baixa (Hz); sem valor = sem filtro. */
  lowpass?: number;
  curve?: 'exp' | 'lin';
}

/** Um tom com envelope (ataque curto + queda) e glissando opcional de `from` até `to`. */
export function tone(ctx: BaseAudioContext, out: AudioNode, t0: number, o: ToneOptions): number {
  const start = t0 + (o.start ?? 0);
  const end = start + o.dur;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.from, start);
  if (o.to !== undefined && o.to !== o.from) {
    if ((o.curve ?? 'exp') === 'exp') osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), end);
    else osc.frequency.linearRampToValueAtTime(o.to, end);
  }
  const peak = o.gain ?? 0.2;
  const attack = Math.min(o.attack ?? 0.004, o.dur / 2);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.linearRampToValueAtTime(peak, start + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, end);
  let node: AudioNode = osc;
  if (o.lowpass) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = o.lowpass;
    osc.connect(lp);
    node = lp;
  }
  node.connect(amp).connect(out);
  osc.start(start);
  osc.stop(end + 0.02);
  return (o.start ?? 0) + o.dur;
}

interface NoiseOptions {
  start?: number;
  dur: number;
  gain?: number;
  /** Varredura do filtro passa-faixa (Hz). */
  from: number;
  to: number;
  q?: number;
}

/** Ruído branco filtrado com varredura de frequência — "whoosh", "scan", estática. */
export function sweepNoise(ctx: BaseAudioContext, out: AudioNode, t0: number, o: NoiseOptions): void {
  const start = t0 + (o.start ?? 0);
  const end = start + o.dur;
  const length = Math.max(1, Math.floor(ctx.sampleRate * o.dur));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = o.q ?? 4;
  bp.frequency.setValueAtTime(o.from, start);
  bp.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), end);
  const amp = ctx.createGain();
  const peak = o.gain ?? 0.15;
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.linearRampToValueAtTime(peak, start + o.dur * 0.25);
  amp.gain.exponentialRampToValueAtTime(0.0001, end);
  src.connect(bp).connect(amp).connect(out);
  src.start(start);
  src.stop(end + 0.02);
}

/** Eco simples (um atraso com realimentação) para dar "espaço" aos sons de destaque. */
export function echo(ctx: BaseAudioContext, input: AudioNode, out: AudioNode, time = 0.13, feedback = 0.32, mix = 0.35): void {
  const delay = ctx.createDelay(1);
  delay.delayTime.value = time;
  const fb = ctx.createGain();
  fb.gain.value = feedback;
  const wet = ctx.createGain();
  wet.gain.value = mix;
  input.connect(delay);
  delay.connect(fb).connect(delay);
  delay.connect(wet).connect(out);
}
