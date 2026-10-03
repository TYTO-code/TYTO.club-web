import { useEffect, useRef, useState } from "react";
import { Hash, Loader2, Mic, MicOff, Phone, PhoneOff, Send, Volume2, X } from "lucide-react";
import { Dialog, DialogContent } from "./ui/dialog";
import type { ConnectionStatus, DiscordBridge, VoiceUiState } from "../hooks/useDiscordBridge";

/*
 * Modal da ponte com o Discord: texto e voz pelo navegador. O estado vive no
 * hook useDiscordBridge (no Navbars), então fechar o modal não derruba a call.
 */

interface Props {
  open: boolean;
  onClose: () => void;
  bridge: DiscordBridge;
}

const CONNECTION_LABEL: Record<ConnectionStatus, string> = {
  idle: "desconectado",
  connecting: "conectando…",
  connected: "conectado",
  reconnecting: "reconectando…",
  denied: "sem permissão",
};

const VOICE_LABEL: Record<VoiceUiState, string> = {
  off: "",
  joining: "preparando o microfone…",
  connecting: "entrando na call…",
  ready: "na call",
  reconnecting: "reconectando à call…",
};

const selectClass =
  "w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:border-violet-500/60 outline-none";
const labelClass = "text-[10px] uppercase tracking-widest font-bold text-slate-400 block mb-1";

export default function DiscordBridgeModal({ open, onClose, bridge }: Props) {
  const { connection, channels, textChannelId, messages, voice, speaking, notice } = bridge;
  const textChannels = channels.filter((channel) => channel.type === "text");
  const voiceChannels = channels.filter((channel) => channel.type === "voice");

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [voiceChannelId, setVoiceChannelId] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  // O canal escolhido no select, ou o primeiro disponível (sem efeito para sincronizar estado).
  const selectedVoiceId = voiceChannels.some((c) => c.id === voiceChannelId) ? voiceChannelId : (voiceChannels[0]?.id ?? "");

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length, open]);

  const connected = connection === "connected";
  const inCall = voice.state !== "off";

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending || !connected) return;
    setSending(true);
    try {
      await bridge.sendMessage(content);
      setDraft("");
    } catch {
      /* o aviso já foi exibido pelo hook */
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar a ponte com o Discord"
          className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="flex items-center gap-3 mb-5 pr-8">
          <div className="p-2.5 rounded-xl bg-violet-500/10">
            <Volume2 className="w-6 h-6 text-violet-400" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white leading-tight">Ponte com o Discord</h2>
            <p className="text-[11px] font-mono text-slate-500" role="status" aria-live="polite">
              {CONNECTION_LABEL[connection]}
              {inCall && ` · ${VOICE_LABEL[voice.state]}`}
            </p>
          </div>
        </div>

        {notice && (
          <div
            role="alert"
            className={`mb-4 flex items-start justify-between gap-3 rounded-lg border px-3 py-2 text-xs ${
              notice.kind === "error"
                ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
                : "border-amber-500/30 bg-amber-500/10 text-amber-200"
            }`}
          >
            <span>{notice.text}</span>
            <button type="button" onClick={bridge.dismissNotice} aria-label="Dispensar aviso" className="shrink-0 opacity-70 hover:opacity-100">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {connection === "idle" && (
          <div className="rounded-xl border border-dashed border-white/10 p-6 text-center">
            <p className="text-sm text-slate-300 mb-1">Converse e participe das calls do Discord direto da TYTO.</p>
            <p className="text-xs text-slate-500 mb-4">
              Suas mensagens saem com o nome e o avatar da sua conta, e a sua voz entra na call por um bot da comunidade.
            </p>
            <button
              type="button"
              onClick={bridge.connect}
              className="px-5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold transition-colors"
            >
              Conectar
            </button>
          </div>
        )}

        {connection === "denied" && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-200">
            Sua conta não está liberada para usar a ponte. Peça a quem administra a ponte para incluir o seu UID na lista de
            acesso.
          </div>
        )}

        {(connection === "connecting" || connection === "reconnecting") && (
          <p className="flex items-center gap-2 text-sm text-slate-400 py-6 justify-center">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            {connection === "connecting" ? "Conectando à ponte…" : "Reconectando à ponte…"}
          </p>
        )}

        {connected && (
          <div className="space-y-5">
            <section aria-label="Texto" className="space-y-3">
              <label>
                <span className={labelClass}>Canal de texto</span>
                <select value={textChannelId} onChange={(event) => bridge.selectTextChannel(event.target.value)} className={selectClass}>
                  {textChannels.length === 0 && <option value="">nenhum canal liberado</option>}
                  {textChannels.map((channel) => (
                    <option key={channel.id} value={channel.id}>
                      # {channel.name}
                    </option>
                  ))}
                </select>
              </label>

              <div
                ref={listRef}
                aria-live="polite"
                aria-label="Mensagens do canal"
                className="h-64 overflow-y-auto rounded-xl border border-white/10 bg-black/30 p-3 space-y-3"
              >
                {messages.length === 0 && (
                  <p className="flex items-center gap-1.5 text-xs text-slate-600 font-mono">
                    <Hash className="w-3 h-3" aria-hidden="true" /> sem mensagens recentes
                  </p>
                )}
                {messages.map((message) => (
                  <article key={message.id} className="flex gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-violet-600/20 border border-violet-500/30 overflow-hidden shrink-0">
                      {message.author.avatarUrl && (
                        <img src={message.author.avatarUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500">
                        <span className="font-bold text-slate-300">{message.author.name}</span>
                        {" · "}
                        {new Date(message.createdAt).toLocaleTimeString()}
                      </p>
                      {/* Sempre como texto: nunca HTML vindo do Discord. */}
                      <p className="text-sm text-slate-200 whitespace-pre-wrap break-words">{message.content}</p>
                      {message.attachments.map((attachment) => (
                        <a
                          key={attachment.url}
                          href={attachment.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block text-xs text-cyan-400 hover:text-cyan-300 truncate"
                        >
                          anexo: {attachment.name}
                        </a>
                      ))}
                    </div>
                  </article>
                ))}
              </div>

              <form onSubmit={(event) => void submit(event)} className="flex gap-2">
                <label className="flex-1">
                  <span className="sr-only">Mensagem</span>
                  <textarea
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        event.currentTarget.form?.requestSubmit();
                      }
                    }}
                    rows={2}
                    maxLength={2000}
                    placeholder="Escreva uma mensagem (Enter envia, Shift+Enter quebra a linha)"
                    className={`${selectClass} resize-none`}
                  />
                </label>
                <button
                  type="submit"
                  disabled={sending || !draft.trim() || !textChannelId}
                  aria-label="Enviar mensagem"
                  className="self-end px-3.5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white disabled:opacity-40 transition-colors"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </form>
            </section>

            <section aria-label="Voz" className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-3">
              <label>
                <span className={labelClass}>Canal de voz</span>
                <select
                  value={inCall ? (voice.channelId ?? "") : selectedVoiceId}
                  onChange={(event) => setVoiceChannelId(event.target.value)}
                  disabled={inCall}
                  className={`${selectClass} disabled:opacity-60`}
                >
                  {voiceChannels.length === 0 && <option value="">nenhum canal liberado</option>}
                  {voiceChannels.map((channel) => (
                    <option key={channel.id} value={channel.id}>
                      {channel.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                {!inCall ? (
                  <button
                    type="button"
                    disabled={!selectedVoiceId}
                    onClick={() => void bridge.joinVoice(selectedVoiceId)}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold disabled:opacity-40 transition-colors"
                  >
                    <Phone className="w-4 h-4" aria-hidden="true" /> Entrar na call
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={bridge.leaveVoice}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold transition-colors"
                    >
                      <PhoneOff className="w-4 h-4" aria-hidden="true" /> Sair
                    </button>
                    <button
                      type="button"
                      onClick={bridge.toggleMute}
                      aria-pressed={voice.muted}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-bold transition-colors ${
                        voice.muted ? "border-amber-500/40 text-amber-300 bg-amber-500/10" : "border-white/10 text-slate-200 hover:bg-white/5"
                      }`}
                    >
                      {voice.muted ? <MicOff className="w-4 h-4" aria-hidden="true" /> : <Mic className="w-4 h-4" aria-hidden="true" />}
                      {voice.muted ? "Desmutar" : "Mutar"}
                    </button>
                  </>
                )}

                <label className="ml-auto flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bridge.alwaysSend}
                    onChange={(event) => bridge.setAlwaysSend(event.target.checked)}
                    className="accent-violet-500"
                  />
                  enviar sempre (sem detecção de voz)
                </label>
              </div>

              <p className="text-xs font-mono text-emerald-400 min-h-[1.25rem]" aria-live="polite">
                {speaking.length > 0 ? `falando: ${speaking.join(", ")}` : ""}
              </p>
              {inCall && voice.format && (
                <p className="text-[10px] text-slate-600 font-mono">
                  áudio: {voice.format === "opus" ? "Opus direto" : "WebM (alternativo)"}
                </p>
              )}
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
