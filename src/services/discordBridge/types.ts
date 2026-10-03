/*
 * Protocolo da ponte (espelha src/protocol.ts do tyto-discord-bridge).
 * Servidor → cliente: JSON abaixo, e binário [uint16 BE speakerId][pacote Opus].
 */

export type AudioFormat = "opus" | "webm";
export type VoiceStatus = "connecting" | "ready" | "reconnecting" | "disconnected";

export interface BridgeChannel {
  id: string;
  name: string;
  type: "text" | "voice";
  parentId: string | null;
}

export interface BridgeMessage {
  id: string;
  channelId: string;
  author: { id: string; name: string; avatarUrl: string | null; bot: boolean; webhook: boolean };
  content: string;
  attachments: { name: string; url: string; contentType: string | null; size: number }[];
  createdAt: number;
}

export type ServerMessage =
  | { t: "ready"; sessionId: string }
  | { t: "text.history"; channelId: string; messages: BridgeMessage[] }
  | { t: "text.message"; message: BridgeMessage }
  | { t: "voice.state"; state: VoiceStatus; channelId?: string; reason?: string }
  | { t: "voice.speaker"; id: number; userId: string; name: string }
  | { t: "error"; code: string; message: string };

export type ClientMessage =
  | { t: "auth"; token: string; sessionId: string }
  | { t: "text.subscribe"; channelId: string }
  | { t: "text.unsubscribe"; channelId: string }
  | { t: "voice.join"; channelId: string; format: AudioFormat }
  | { t: "voice.leave" };
