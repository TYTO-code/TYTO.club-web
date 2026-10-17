import { useEffect, useState } from 'react';
import { Loader2, MessageCircle, Save } from 'lucide-react';
import { getDiscordInviteLink, setDiscordInviteLink } from '../../services/platformConfigService';
import { isValidDiscordInviteUrl } from '../../utils/discordInvite';
import { useAlertModal } from '../AlertModalProvider';

interface DiscordInvitePanelProps {
  currentUid?: string;
}

/**
 * Link de convite da comunidade no Discord, mostrado para visitantes em `/login` — qualquer Rex em
 * exercício pode definir ou trocar (é um link só, da comunidade inteira, não por país). A regra do
 * Firestore (`platform_config/discord_invite`) é quem de fato restringe a escrita; isto só dá a
 * tela para fazer isso.
 */
export default function DiscordInvitePanel({ currentUid }: DiscordInvitePanelProps) {
  const { showAlert } = useAlertModal();
  const [loading, setLoading] = useState(true);
  const [currentLink, setCurrentLink] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getDiscordInviteLink()
      .then((url) => {
        if (cancelled) return;
        setCurrentLink(url);
        setDraft(url ?? '');
      })
      .catch((error) => {
        console.error('Erro ao buscar o link do Discord:', error);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const trimmedDraft = draft.trim();
  const isValid = trimmedDraft.length === 0 || isValidDiscordInviteUrl(trimmedDraft);
  const isUnchanged = trimmedDraft === (currentLink ?? '');

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!currentUid || !isValidDiscordInviteUrl(trimmedDraft)) return;

    setIsSaving(true);
    try {
      await setDiscordInviteLink(trimmedDraft, currentUid);
      setCurrentLink(trimmedDraft);
      showAlert('Link do Discord atualizado — já aparece em /login.', { type: 'success' });
    } catch (error) {
      console.error('Erro ao gravar o link do Discord:', error);
      showAlert(error instanceof Error ? error.message : 'Não foi possível gravar o link.', { type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="hud-panel-violet p-6">
      <h3 className="hud-label text-violet-400 mb-4">
        <MessageCircle className="w-3.5 h-3.5" />
        Convite da comunidade no Discord
      </h3>
      <p className="text-xs text-slate-500 mb-4">
        Mostrado para visitantes em <code className="text-slate-400">/login</code>, antes de criarem
        conta. Só um Rex em exercício consegue trocar.
      </p>

      {loading ? (
        <p className="text-sm text-slate-500 font-mono flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Carregando...
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="url"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="https://discord.gg/seu-convite"
            disabled={isSaving}
            className="w-full bg-black/50 border border-white/10 focus:border-violet-500/50 rounded-lg text-sm text-white h-10 px-3 outline-none transition-all disabled:opacity-50"
          />
          {!isValid && (
            <p className="text-xs text-rose-400">
              Link inválido — use um convite do Discord (https://discord.gg/... ou
              https://discord.com/invite/...).
            </p>
          )}
          <button
            type="submit"
            disabled={isSaving || !isValid || isUnchanged || trimmedDraft.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-500/20 text-violet-300 border border-violet-500/30 text-xs font-bold uppercase tracking-widest hover:bg-violet-500/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Salvar
          </button>
        </form>
      )}
    </div>
  );
}
