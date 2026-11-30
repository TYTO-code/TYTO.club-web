import { useEffect, useState } from 'react';
import { Film, Loader2, Trash2 } from 'lucide-react';
import { createRoleVideo, deleteRoleVideo, listRoleVideos, updateRoleVideo } from '../../services/roleVideoService';
import { useAlertModal } from '../AlertModalProvider';
import AudienceBadge from '../videos/AudienceBadge';
import { AUDIENCE_LABELS, type RoleVideo, type VideoAudience } from '../../utils/roleVideos';

const inputClass =
  'bg-black/50 border border-white/10 focus:border-cyan-500/50 rounded-lg text-sm text-white h-10 px-3 outline-none transition-all disabled:opacity-50';

/**
 * Cadastro dos vídeos da aba Vídeos e escolha de quem pode ver cada um (Todos, Tribunos, Conselheiros
 * ou Rex, em escada). Só Conselheiros (Rex e admin inclusos) cadastram e definem o público; quem
 * decide é a TYTO.club-API (`/api/videos`), que também só lista o que o cargo de quem pede alcança.
 */
export default function VideoManagementPanel() {
  const { showAlert, showConfirm } = useAlertModal();
  const [videos, setVideos] = useState<RoleVideo[]>([]);
  const [audiences, setAudiences] = useState<VideoAudience[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [audience, setAudience] = useState<VideoAudience | ''>('');
  const [busy, setBusy] = useState(false);
  const [workingId, setWorkingId] = useState<string | null>(null);

  function reload() {
    setLoading(true);
    listRoleVideos()
      .then((list) => {
        setVideos(list.videos);
        setAudiences(list.publishableAudiences);
      })
      .catch((error) => console.error('Erro ao carregar vídeos:', error))
      .finally(() => setLoading(false));
  }

  useEffect(reload, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!audience) return;
    setBusy(true);
    try {
      await createRoleVideo({ title, description, url, audience });
      setTitle('');
      setDescription('');
      setUrl('');
      setAudience('');
      showAlert(`Vídeo cadastrado para: ${AUDIENCE_LABELS[audience].hint}.`, { type: 'success' });
      reload();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível cadastrar o vídeo.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function handleAudience(video: RoleVideo, next: VideoAudience) {
    if (next === video.audience) return;
    setWorkingId(video.id);
    try {
      const saved = await updateRoleVideo(video.id, { audience: next });
      setVideos((prev) => prev.map((v) => (v.id === video.id ? { ...v, audience: saved.audience } : v)));
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível mudar o público.', { type: 'error' });
    } finally {
      setWorkingId(null);
    }
  }

  async function handleDelete(video: RoleVideo) {
    const confirmed = await showConfirm(`Remover o vídeo "${video.title}"?`, { confirmLabel: 'Remover', tone: 'danger' });
    if (!confirmed) return;
    setWorkingId(video.id);
    try {
      await deleteRoleVideo(video.id);
      setVideos((prev) => prev.filter((v) => v.id !== video.id));
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível remover o vídeo.', { type: 'error' });
    } finally {
      setWorkingId(null);
    }
  }

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <Film className="w-4 h-4 text-cyan-400" />
        Vídeos
      </h4>
      <p className="text-xs text-slate-500 mb-4">
        Link do YouTube ou Vimeo. Escolha quem pode ver: um cargo acima também vê os de baixo (Rex vê os de
        Conselheiro e Tribuno). Para vídeo restrito, deixe-o como "Não listado" no YouTube, nunca "Público".
      </p>

      {audiences.length > 0 && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-2 mb-5">
          <input type="text" placeholder="Título do vídeo" value={title} onChange={(e) => setTitle(e.target.value)} disabled={busy} maxLength={120} className={inputClass} />
          <textarea
            placeholder="Descrição"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={busy}
            rows={2}
            maxLength={1000}
            className="bg-black/50 border border-white/10 focus:border-cyan-500/50 rounded-lg text-sm text-white px-3 py-2 outline-none transition-all disabled:opacity-50 resize-none"
          />
          <input type="url" placeholder="Link do vídeo (YouTube ou Vimeo)" value={url} onChange={(e) => setUrl(e.target.value)} disabled={busy} className={inputClass} />
          <label className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Quem pode ver</span>
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value as VideoAudience | '')}
              disabled={busy}
              className={inputClass}
            >
              <option value="">Escolha o público…</option>
              {audiences.map((a) => (
                <option key={a} value={a}>
                  {AUDIENCE_LABELS[a].label} ({AUDIENCE_LABELS[a].hint.toLowerCase()})
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            disabled={busy || !title.trim() || !url.trim() || !audience}
            className="self-start bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 px-5 h-10 rounded-lg font-bold uppercase tracking-widest text-white text-xs flex items-center gap-2"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Cadastrar vídeo'}
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-slate-500 font-mono">Carregando...</p>
      ) : videos.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono">Nenhum vídeo cadastrado ainda.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {videos.map((video) => (
            <div key={video.id} className="p-3 flex flex-wrap items-center justify-between gap-3 cmd-card">
              <div className="min-w-0 basis-full sm:basis-0 flex-1">
                <p className="text-sm font-bold text-slate-200 truncate">{video.title}</p>
                <p className="text-[10px] text-slate-500 truncate">{video.description || video.url}</p>
              </div>
              {video.canManage && audiences.length > 0 ? (
                <select
                  aria-label={`Quem pode ver "${video.title}"`}
                  value={video.audience ?? ''}
                  disabled={workingId === video.id}
                  onChange={(e) => handleAudience(video, e.target.value as VideoAudience)}
                  className="bg-black/50 border border-white/10 rounded-lg text-xs text-white h-8 px-2 outline-none disabled:opacity-50"
                >
                  {!video.audience && <option value="">Restrito (corrigir)</option>}
                  {audiences.map((a) => (
                    <option key={a} value={a}>
                      {AUDIENCE_LABELS[a].label}
                    </option>
                  ))}
                </select>
              ) : (
                <AudienceBadge audience={video.audience} />
              )}
              {video.canManage && (
                <button
                  type="button"
                  disabled={workingId === video.id}
                  onClick={() => handleDelete(video)}
                  title="Remover vídeo"
                  className="shrink-0 p-2 text-slate-500 hover:text-red-400 transition-colors disabled:opacity-50"
                >
                  {workingId === video.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
