import type { ClientMessage, ServerMessage } from "./types";

/*
 * WebSocket da ponte com autenticação pela primeira mensagem e reconexão com
 * backoff exponencial. A cada reconexão pede um ID token novo ao Firebase (o
 * token dura 1 hora).
 */

/** Fechamento com este código = token recusado (ou fora da allowlist): não adianta tentar de novo. */
const CLOSE_DENIED = 4003;
const MAX_BACKOFF_MS = 30_000;

export type SocketState = "connecting" | "open" | "reconnecting" | "denied" | "closed";

interface Options {
  url: string;
  getToken: () => Promise<string>;
  sessionId: string;
  onState: (state: SocketState) => void;
  /** A ponte aceitou o token. Chega de novo a cada reconexão. */
  onReady: () => void;
  onMessage: (message: ServerMessage) => void;
  onBinary: (data: ArrayBuffer) => void;
}

export class BridgeSocket {
  private ws: WebSocket | null = null;
  private backoff = 1000;
  private stopped = false;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly options: Options) {}

  connect(): void {
    this.stopped = false;
    void this.open(false);
  }

  send(message: ClientMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(message));
  }

  sendBinary(bytes: Uint8Array): void {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(bytes);
  }

  get isOpen(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  close(): void {
    this.stopped = true;
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = null;
    const ws = this.ws;
    this.ws = null;
    ws?.close(1000, "fechado pelo cliente");
    this.options.onState("closed");
  }

  private async open(isRetry: boolean): Promise<void> {
    const { options } = this;
    options.onState(isRetry ? "reconnecting" : "connecting");

    let token: string;
    try {
      token = await options.getToken();
    } catch {
      this.scheduleRetry();
      return;
    }
    if (this.stopped) return;

    const ws = new WebSocket(options.url);
    ws.binaryType = "arraybuffer";
    this.ws = ws;

    ws.onopen = () => {
      const auth: ClientMessage = { t: "auth", token, sessionId: options.sessionId };
      ws.send(JSON.stringify(auth));
    };

    ws.onmessage = (event: MessageEvent<string | ArrayBuffer>) => {
      if (typeof event.data !== "string") {
        options.onBinary(event.data);
        return;
      }
      let message: ServerMessage;
      try {
        message = JSON.parse(event.data) as ServerMessage;
      } catch {
        return;
      }
      if (message.t === "ready") {
        this.backoff = 1000;
        options.onState("open");
        options.onReady();
      }
      options.onMessage(message);
    };

    ws.onclose = (event) => {
      if (this.ws !== ws) return; // um socket antigo fechando não conta
      this.ws = null;
      if (this.stopped) return;
      if (event.code === CLOSE_DENIED) {
        this.stopped = true;
        options.onState("denied");
        return;
      }
      this.scheduleRetry();
    };
  }

  private scheduleRetry(): void {
    if (this.stopped) return;
    this.options.onState("reconnecting");
    this.retryTimer = setTimeout(() => void this.open(true), this.backoff);
    this.backoff = Math.min(this.backoff * 2, MAX_BACKOFF_MS);
  }
}
