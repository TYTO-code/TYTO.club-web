/*
 * Discord → navegador: quadros [uint16 BE speakerId][Opus]. Um AudioDecoder
 * (WebCodecs) por falante; a mixagem é a soma natural no WebAudio. A saída vai
 * para um <audio> via MediaStreamDestination.
 */

const SAMPLE_RATE = 48000;
const FRAME_US = 20000;
const JITTER_S = 0.06;
const MAX_LAG_S = 0.5;
const MAX_DECODE_QUEUE = 20;
const SPEAKING_WINDOW_MS = 300;
const HEADER_BYTES = 2;
const SILENCE_MAX = 3;

interface Speaker {
  decoder: AudioDecoder;
  nextTime: number;
  timestamp: number;
  lastAt: number;
}

export class Player {
  private readonly ctx: AudioContext;
  private readonly output: GainNode;
  private readonly speakers = new Map<number, Speaker>();
  private readonly names = new Map<number, string>();

  /** Tem de ser criado num clique do usuário (política de autoplay). */
  constructor(private readonly audio: HTMLAudioElement) {
    this.ctx = new AudioContext({ sampleRate: SAMPLE_RATE, latencyHint: "interactive" });
    const destination = this.ctx.createMediaStreamDestination();
    this.output = this.ctx.createGain();
    this.output.connect(destination);
    this.audio.srcObject = destination.stream;
  }

  static supported(): boolean {
    return "AudioDecoder" in window;
  }

  async start(): Promise<void> {
    await this.ctx.resume();
    await this.audio.play().catch(() => undefined);
  }

  setName(id: number, name: string): void {
    this.names.set(id, name);
  }

  /** Quadro binário vindo do WebSocket. */
  handle(buffer: ArrayBuffer): void {
    if (buffer.byteLength <= HEADER_BYTES + SILENCE_MAX) return;
    const id = new DataView(buffer).getUint16(0);
    const speaker = this.speakerFor(id);
    speaker.lastAt = performance.now();

    const { decoder } = speaker;
    if (decoder.state !== "configured" || decoder.decodeQueueSize > MAX_DECODE_QUEUE) return;
    decoder.decode(
      new EncodedAudioChunk({ type: "key", timestamp: speaker.timestamp, data: new Uint8Array(buffer, HEADER_BYTES) })
    );
    speaker.timestamp += FRAME_US;
  }

  private speakerFor(id: number): Speaker {
    const known = this.speakers.get(id);
    if (known) return known;
    const speaker = { nextTime: 0, timestamp: 0, lastAt: 0 } as Speaker;
    speaker.decoder = this.createDecoder(speaker);
    this.speakers.set(id, speaker);
    return speaker;
  }

  private createDecoder(speaker: Speaker): AudioDecoder {
    const decoder = new AudioDecoder({
      output: (data) => this.schedule(speaker, data),
      error: (error) => {
        console.warn("Falha ao decodificar áudio; recriando o decoder:", error);
        speaker.decoder = this.createDecoder(speaker);
      },
    });
    decoder.configure({ codec: "opus", sampleRate: SAMPLE_RATE, numberOfChannels: 2 });
    return decoder;
  }

  private schedule(speaker: Speaker, data: AudioData): void {
    const frames = data.numberOfFrames;
    const channels = data.numberOfChannels;
    const buffer = this.ctx.createBuffer(channels, frames, data.sampleRate);
    for (let c = 0; c < channels; c += 1) {
      const plane = new Float32Array(frames);
      data.copyTo(plane, { planeIndex: c, format: "f32-planar" });
      buffer.copyToChannel(plane, c);
    }
    data.close();

    const node = this.ctx.createBufferSource();
    node.buffer = buffer;
    node.connect(this.output);

    // Pequeno jitter buffer por falante; se atrasar demais, ressincroniza.
    const now = this.ctx.currentTime;
    if (speaker.nextTime < now + 0.01 || speaker.nextTime > now + MAX_LAG_S) speaker.nextTime = now + JITTER_S;
    node.start(speaker.nextTime);
    speaker.nextTime += buffer.duration;
  }

  /** Nomes de quem mandou áudio nos últimos 300 ms. */
  speakingNames(): string[] {
    const now = performance.now();
    const names: string[] = [];
    for (const [id, speaker] of this.speakers) {
      if (now - speaker.lastAt < SPEAKING_WINDOW_MS) names.push(this.names.get(id) ?? `#${id}`);
    }
    return names;
  }

  async stop(): Promise<void> {
    for (const speaker of this.speakers.values()) {
      if (speaker.decoder.state !== "closed") speaker.decoder.close();
    }
    this.speakers.clear();
    this.audio.srcObject = null;
    if (this.ctx.state !== "closed") await this.ctx.close();
  }
}
