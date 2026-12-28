import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { linkDiscord, unlinkDiscord } from '../services/discordLinkService';

interface DiscordLinkFieldProps {
  /** `users/{uid}.discordId` (só a API grava). */
  discordId?: string;
  /** `users/{uid}.discordVerified`: o vínculo passou pelo código da Atena. */
  verified?: boolean;
}

/** Vínculo do Discord por código: o membro digita /vincular no Discord e informa o código aqui. */
export default function DiscordLinkField({ discordId, verified }: DiscordLinkFieldProps) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const linked = Boolean(discordId && verified);

  const run = async (action: () => Promise<void>, okText: string) => {
    setBusy(true);
    setMessage(null);
    try {
      await action();
      setCode('');
      setMessage({ ok: true, text: okText });
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : 'Não foi possível concluir.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <label className="text-[10px] uppercase tracking-widest font-bold text-slate-400 block mb-1 ml-0.5">Discord</label>
      {linked ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
          <span className="flex items-center gap-2 text-sm text-slate-200">
            <MessageCircle size={16} className="text-emerald-400" /> Vinculado
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={() => run(unlinkDiscord, 'Discord desvinculado.')}
            className="text-[10px] uppercase tracking-widest font-bold text-rose-400 disabled:opacity-50"
          >
            Desvincular
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <div className="relative flex items-center flex-1">
            <MessageCircle size={16} className="absolute left-3 text-slate-500 pointer-events-none" />
            <input
              type="text"
              placeholder="Código do /vincular"
              value={code}
              maxLength={12}
              autoComplete="off"
              onChange={(e) => setCode(e.target.value)}
              className="field-search"
            />
          </div>
          <button
            type="button"
            disabled={busy || code.trim().length < 8}
            onClick={() => run(() => linkDiscord(code), 'Discord vinculado.')}
            className="text-[10px] uppercase tracking-widest font-bold text-cyan-300 disabled:opacity-50"
          >
            Vincular
          </button>
        </div>
      )}
      <p className="mt-1 text-[10px] text-slate-500 ml-0.5">
        No servidor do Discord, use /vincular e informe aqui o código que a Atena responder (vale 10 minutos).
      </p>
      {message && (
        <p className={`mt-1 text-[10px] ml-0.5 ${message.ok ? 'text-emerald-400' : 'text-rose-400'}`}>{message.text}</p>
      )}
    </div>
  );
}
