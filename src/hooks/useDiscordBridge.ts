import { useCallback, useEffect, useRef, useState } from "react";
import { auth } from "../services/firebase";
import { BRIDGE_HTTP_URL, BRIDGE_WS_URL } from "../services/discordBridge/config";
import { BridgeSocket, type SocketState } from "../services/discordBridge/bridgeSocket";
import { Mic } from "../services/discordBridge/mic";
import { Player } from "../services/discordBridge/player";
import type { AudioFormat, BridgeChannel, BridgeMessage, ServerMessage } from "../services/discordBridge/types";

/*
 * Estado da ponte com o Discord (repo tyto-discord-bridge).
 *
 * Fica num hook (e não dentro do modal) para a conexão e a call continuarem
 * com o modal fechado. Nada conecta até `connect()` ser chamado — a partir de um
 * clique, porque o áudio do navegador exige um gesto do usuário.
 */

export type ConnectionStatus = "idle" | "connecting" | "connected" | "reconnecting" | "denied";
export type VoiceUiState = "off" | "joining" | "connecting" | "ready" | "reconnecting";

export interface VoiceUi {
  state: VoiceUiState;
  channelId: string | null;
  format: AudioFormat | null;
  muted: boolean;
}

export interface BridgeNotice {
  kind: "info" | "error";
  text: string;
}

const MAX_MESSAGES = 200;
const SESSION_KEY = "tyto.bridge.sessionId";
const FATAL_VOICE_ERRORS = new Set([
  "voice_busy",
  "connect_failed",
  "missing_permissions",
  "channel_not_allowed",
  "channel_not_found",
]);
const DISCONNECT_REASONS: Record<string, string> = {
  idle: "Saiu da call por inatividade.",
  owner_gone: "Saiu da call: a conexão com a ponte foi perdida.",
  removed: "Você foi removido do canal de voz.",
  reconnect_failed: "Não foi possível reconectar à call.",
  shutdown: "A ponte foi reiniciada e a call foi encerrada.",
};

const VOICE_OFF: VoiceUi = { state: "off", channelId: null, format: null, muted: false };

function sessionId(): string {
  try {
    const stored = sessionStorage.getItem(SESSION_KEY);
    if (stored) return stored;
    const created = crypto.randomUUID().replace(/-/g, "");
    sessionStorage.setItem(SESSION_KEY, created);
    return created;
  } catch {
    return crypto.randomUUID().replace(/-/g, "");
  }
}

async function idToken(): Promise<string> {
  if (typeof auth.authStateReady === "function") await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) throw new Error("Você precisa estar autenticado.");
  return user.getIdToken();
}

async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const response = await fetch(`${BRIDGE_HTTP_URL}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${await idToken()}`,
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  const body = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) throw new Error(body.error ?? `HTTP ${response.status}`);
  return body;
}

export function useDiscordBridge() {
  const [connection, setConnection] = useState<ConnectionStatus>("idle");
  const [channels, setChannels] = useState<BridgeChannel[]>([]);
  const [textChannelId, setTextChannelId] = useState("");
  const [messages, setMessages] = useState<BridgeMessage[]>([]);
  const [voice, setVoice] = useState<VoiceUi>(VOICE_OFF);
  const [speaking, setSpeaking] = useState<string[]>([]);
  const [alwaysSend, setAlwaysSendState] = useState(false);
  const [notice, setNotice] = useState<BridgeNotice | null>(null);

  const socketRef = useRef<BridgeSocket | null>(null);
  const textChannelRef = useRef("");
  const alwaysSendRef = useRef(false);
  const mutedRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const callRef = useRef<{ mic: Mic; player: Player; channelId: string; format: AudioFormat } | null>(null);

  const fail = useCallback((error: unknown) => {
    setNotice({ kind: "error", text: error instanceof Error ? error.message : "Erro inesperado." });
  }, []);

  /** Libera microfone e player e volta a interface ao estado "fora da call". */
  const stopCall = useCallback(async () => {
    const call = callRef.current;
    callRef.current = null;
    mutedRef.current = false;
    setVoice(VOICE_OFF);
    setSpeaking([]);
    await call?.mic.stop();
    await call?.player.stop();
  }, []);

  const loadChannels = useCallback(async () => {
    try {
      const { channels: list } = await api<{ channels: BridgeChannel[] }>("/api/channels");
      setChannels(list);
      if (!textChannelRef.current) {
        const first = list.find((channel) => channel.type === "text");
        if (first) {
          textChannelRef.current = first.id;
          setTextChannelId(first.id);
        }
      }
      if (textChannelRef.current) socketRef.current?.send({ t: "text.subscribe", channelId: textChannelRef.current });
    } catch (error) {
      fail(error);
    }
  }, [fail]);

  const onVoiceState = useCallback(
    (msg: Extract<ServerMessage, { t: "voice.state" }>) => {
      const call = callRef.current;
      if (msg.state === "ready" && call) {
        if (!call.mic.started) call.mic.start((packet) => socketRef.current?.sendBinary(packet));
        else if (msg.reason === "resumed") call.mic.restart(); // WebM: novo cabeçalho
        setVoice((current) => ({ ...current, state: "ready" }));
      } else if (msg.state === "connecting") {
        setVoice((current) => ({ ...current, state: "connecting" }));
      } else if (msg.state === "reconnecting") {
        setVoice((current) => ({ ...current, state: "reconnecting" }));
      } else if (msg.state === "disconnected") {
        if (msg.reason && msg.reason !== "left") {
          setNotice({ kind: "info", text: DISCONNECT_REASONS[msg.reason] ?? `Call encerrada (${msg.reason}).` });
        }
        void stopCall();
      }
    },
    [stopCall]
  );

  const onMessage = useCallback(
    (msg: ServerMessage) => {
      switch (msg.t) {
        case "text.history":
          if (msg.channelId === textChannelRef.current) setMessages(msg.messages);
          break;
        case "text.message":
          if (msg.message.channelId === textChannelRef.current) {
            setMessages((current) => [...current, msg.message].slice(-MAX_MESSAGES));
          }
          break;
        case "voice.speaker":
          callRef.current?.player.setName(msg.id, msg.name);
          break;
        case "voice.state":
          onVoiceState(msg);
          break;
        case "error":
          setNotice({ kind: "error", text: msg.message });
          if (FATAL_VOICE_ERRORS.has(msg.code)) void stopCall();
          break;
        default:
          break;
      }
    },
    [onVoiceState, stopCall]
  );

  const onSocketState = useCallback((state: SocketState) => {
    setConnection(
      state === "open"
        ? "connected"
        : state === "connecting"
          ? "connecting"
          : state === "reconnecting"
            ? "reconnecting"
            : state === "denied"
              ? "denied"
              : "idle"
    );
  }, []);

  const onReady = useCallback(() => {
    void loadChannels();
    // Reconexão com a call ativa: a mesma sessão reassume sem reentrar no Discord.
    const call = callRef.current;
    if (call) socketRef.current?.send({ t: "voice.join", channelId: call.channelId, format: call.format });
  }, [loadChannels]);

  /** Chame a partir de um clique. Idempotente. */
  const connect = useCallback(() => {
    if (socketRef.current) return;
    setNotice(null);
    const socket = new BridgeSocket({
      url: BRIDGE_WS_URL,
      getToken: idToken,
      sessionId: sessionId(),
      onState: onSocketState,
      onReady,
      onMessage,
      onBinary: (data) => callRef.current?.player.handle(data),
    });
    socketRef.current = socket;
    socket.connect();
  }, [onMessage, onReady, onSocketState]);

  const selectTextChannel = useCallback((channelId: string) => {
    const socket = socketRef.current;
    if (textChannelRef.current) socket?.send({ t: "text.unsubscribe", channelId: textChannelRef.current });
    textChannelRef.current = channelId;
    setTextChannelId(channelId);
    setMessages([]);
    if (channelId) socket?.send({ t: "text.subscribe", channelId });
  }, []);

  /** Sem render otimista: a mensagem aparece quando volta do canal do Discord. */
  const sendMessage = useCallback(
    async (content: string) => {
      const channelId = textChannelRef.current;
      if (!channelId || !content.trim()) return;
      try {
        await api("/api/text/send", { method: "POST", body: { channelId, content } });
      } catch (error) {
        fail(error);
        throw error;
      }
    },
    [fail]
  );

  /** Chame a partir de um clique (o AudioContext do player exige o gesto). */
  const joinVoice = useCallback(
    async (channelId: string) => {
      if (callRef.current || !socketRef.current?.isOpen) return;
      if (!Player.supported()) {
        setNotice({ kind: "error", text: "Este navegador não decodifica Opus (WebCodecs). Use o Chrome ou o Edge." });
        return;
      }
      setNotice(null);
      setVoice({ state: "joining", channelId, format: null, muted: false });

      try {
        audioRef.current ??= new Audio();
        const player = new Player(audioRef.current);
        await player.start();
        const mic = new Mic(alwaysSendRef.current, (error) => fail(error));
        // O formato precisa estar decidido antes do voice.join.
        const format = await mic.prepare();
        callRef.current = { mic, player, channelId, format };
        setVoice({ state: "connecting", channelId, format, muted: false });
        socketRef.current?.send({ t: "voice.join", channelId, format });
      } catch (error) {
        fail(error instanceof Error && error.name === "NotAllowedError" ? new Error("Permissão do microfone negada.") : error);
        await stopCall();
      }
    },
    [fail, stopCall]
  );

  const leaveVoice = useCallback(() => {
    socketRef.current?.send({ t: "voice.leave" });
    void stopCall();
  }, [stopCall]);

  const toggleMute = useCallback(() => {
    const call = callRef.current;
    if (!call) return;
    const muted = !mutedRef.current;
    mutedRef.current = muted;
    call.mic.setMuted(muted);
    setVoice((current) => ({ ...current, muted }));
  }, []);

  const setAlwaysSend = useCallback((value: boolean) => {
    alwaysSendRef.current = value;
    setAlwaysSendState(value);
    callRef.current?.mic.setAlwaysSend(value);
  }, []);

  const shutdown = useCallback(() => {
    socketRef.current?.send({ t: "voice.leave" });
    void stopCall();
    socketRef.current?.close();
    socketRef.current = null;
  }, [stopCall]);

  // Fechar a aba sai da call na hora (o grace de 10 s da ponte é só para queda de rede).
  useEffect(() => {
    const onPageHide = () => {
      if (callRef.current) socketRef.current?.send({ t: "voice.leave" });
    };
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      shutdown();
    };
  }, [shutdown]);

  // Indicador de quem está falando, enquanto houver call.
  const inCall = voice.state !== "off";
  useEffect(() => {
    if (!inCall) return;
    const timer = setInterval(() => {
      const names = callRef.current?.player.speakingNames() ?? [];
      setSpeaking((current) => (current.join("|") === names.join("|") ? current : names));
    }, 250);
    return () => clearInterval(timer);
  }, [inCall]);

  return {
    connection,
    channels,
    textChannelId,
    messages,
    voice,
    speaking,
    alwaysSend,
    notice,
    dismissNotice: () => setNotice(null),
    connect,
    selectTextChannel,
    sendMessage,
    joinVoice,
    leaveVoice,
    toggleMute,
    setAlwaysSend,
  };
}

export type DiscordBridge = ReturnType<typeof useDiscordBridge>;
