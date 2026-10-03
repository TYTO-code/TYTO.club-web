import type { AudioFormat } from "./types";

/*
 * Microfone → pacotes de áudio para a ponte.
 *
 * Caminho principal: AudioWorklet (quadros de 20 ms) → VAD por RMS →
 * AudioEncoder (WebCodecs, Opus 64 kbps mono) → pacote Opus cru.
 * Alternativa automática: MediaRecorder WebM/Opus em pedaços de 40 ms; a ponte
 * extrai os pacotes no servidor.
 */

const SAMPLE_RATE = 48000;
const FRAME_US = 20000;
const VAD_THRESHOLD = 0.01; // RMS ≈ -40 dBFS
const VAD_HANGOVER_MS = 600;
const MAX_ENCODE_QUEUE = 10;
const WORKLET_URL = "/discord-mic-worklet.js";

// `application` ainda não consta nos tipos do lib.dom do TypeScript (o Chromium aceita).
const ENCODER_CONFIG = {
  codec: "opus",
  sampleRate: SAMPLE_RATE,
  numberOfChannels: 1,
  bitrate: 64000,
  opus: { frameDuration: FRAME_US, application: "voip", usedtx: false },
} as AudioEncoderConfig;

type Send = (packet: Uint8Array) => void;

export class Mic {
  mode: AudioFormat | null = null;
  started = false;

  private muted = false;
  private alwaysSend: boolean;
  private send: Send | null = null;
  private lastVoiceAt = 0;
  private timestamp = 0;
  private stream: MediaStream | null = null;
  private ctx: AudioContext | null = null;
  private worklet: AudioWorkletNode | null = null;
  private encoder: AudioEncoder | null = null;
  private recorder: MediaRecorder | null = null;

  constructor(
    alwaysSend: boolean,
    private readonly onError: (error: Error) => void
  ) {
    this.alwaysSend = alwaysSend;
  }

  /** Abre o microfone e decide o formato ('opus' | 'webm') antes do voice.join. */
  async prepare(): Promise<AudioFormat> {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });

    try {
      await this.prepareWebCodecs();
      this.mode = "opus";
    } catch (error) {
      console.warn("WebCodecs/AudioWorklet indisponível, usando MediaRecorder:", error);
      await this.teardownWebCodecs();
      if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) {
        throw new Error("Este navegador não grava Opus. Use um navegador Chromium recente.");
      }
      this.mode = "webm";
    }
    return this.mode;
  }

  private async prepareWebCodecs(): Promise<void> {
    if (!("AudioEncoder" in window) || !("AudioWorkletNode" in window)) throw new Error("sem WebCodecs/AudioWorklet");
    const support = await AudioEncoder.isConfigSupported(ENCODER_CONFIG);
    if (!support.supported) throw new Error("Opus não suportado pelo AudioEncoder");
    if (!this.stream) throw new Error("microfone não aberto");

    const ctx = new AudioContext({ sampleRate: SAMPLE_RATE });
    this.ctx = ctx;
    if (ctx.sampleRate !== SAMPLE_RATE) throw new Error("AudioContext não está em 48 kHz");

    await ctx.audioWorklet.addModule(WORKLET_URL);
    const source = ctx.createMediaStreamSource(this.stream);
    const worklet = new AudioWorkletNode(ctx, "mic-frames", {
      numberOfInputs: 1,
      numberOfOutputs: 1,
      channelCount: 1,
      channelCountMode: "explicit",
    });
    this.worklet = worklet;
    // Saída muda até o destino: garante que o worklet continue processando.
    const sink = ctx.createGain();
    sink.gain.value = 0;
    source.connect(worklet).connect(sink).connect(ctx.destination);

    this.encoder = new AudioEncoder({
      output: (chunk) => {
        const packet = new Uint8Array(chunk.byteLength);
        chunk.copyTo(packet);
        this.send?.(packet);
      },
      error: (error) => this.onError(error),
    });
    this.encoder.configure(ENCODER_CONFIG);
    worklet.port.onmessage = (event: MessageEvent<Float32Array>) => this.onFrame(event.data);
  }

  private async teardownWebCodecs(): Promise<void> {
    try {
      if (this.encoder && this.encoder.state !== "closed") this.encoder.close();
    } catch {
      /* já fechado */
    }
    this.encoder = null;
    this.worklet?.disconnect();
    this.worklet = null;
    if (this.ctx && this.ctx.state !== "closed") await this.ctx.close();
    this.ctx = null;
  }

  private onFrame(frame: Float32Array): void {
    const encoder = this.encoder;
    if (!this.started || this.muted || !encoder) return;

    let sum = 0;
    for (let i = 0; i < frame.length; i += 1) sum += (frame[i] ?? 0) ** 2;
    const rms = Math.sqrt(sum / frame.length);
    const now = performance.now();
    if (rms > VAD_THRESHOLD) this.lastVoiceAt = now;
    if (!this.alwaysSend && now - this.lastVoiceAt > VAD_HANGOVER_MS) return;

    // Encoder atrasado (aba em segundo plano): descarta em vez de acumular latência.
    if (encoder.encodeQueueSize > MAX_ENCODE_QUEUE) return;

    const data = new AudioData({
      format: "f32",
      sampleRate: SAMPLE_RATE,
      numberOfFrames: frame.length,
      numberOfChannels: 1,
      timestamp: this.timestamp,
      data: frame as BufferSource,
    });
    this.timestamp += FRAME_US;
    encoder.encode(data);
    data.close();
  }

  /** Começa a enviar. No modo WebM só depois de voice.state 'ready'. */
  start(send: Send): void {
    this.send = send;
    this.started = true;
    if (this.mode === "webm") this.startRecorder();
  }

  /** WebM após reconexão: novo MediaRecorder = novo cabeçalho para o servidor. */
  restart(): void {
    if (this.mode !== "webm" || !this.started) return;
    this.stopRecorder();
    this.startRecorder();
  }

  private startRecorder(): void {
    if (!this.stream) return;
    const recorder = new MediaRecorder(this.stream, { mimeType: "audio/webm;codecs=opus", audioBitsPerSecond: 64000 });
    this.recorder = recorder;
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) void event.data.arrayBuffer().then((buffer) => this.send?.(new Uint8Array(buffer)));
    };
    recorder.start(40);
    if (this.muted) recorder.pause();
  }

  private stopRecorder(): void {
    const recorder = this.recorder;
    this.recorder = null;
    if (!recorder) return;
    // stop() ainda solta um último pedaço do fluxo antigo; não pode ir para o servidor.
    recorder.ondataavailable = null;
    if (recorder.state !== "inactive") recorder.stop();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    const recorder = this.recorder;
    if (!recorder) return;
    if (muted && recorder.state === "recording") recorder.pause();
    if (!muted && recorder.state === "paused") recorder.resume();
  }

  setAlwaysSend(value: boolean): void {
    this.alwaysSend = value;
  }

  async stop(): Promise<void> {
    this.started = false;
    this.send = null;
    this.stopRecorder();
    await this.teardownWebCodecs();
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
  }
}
