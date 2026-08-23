import { useEffect, useState } from 'react';
import { Film, Loader2, Trash2 } from 'lucide-react';
import { createExplainerVideo, deleteExplainerVideo, listExplainerVideos } from '../../services/explainerVideoService';
import { useAlertModal } from '../AlertModalProvider';
import type { ExplainerVideo } from '../../types/explainerVideo';

interface VideoManagementPanelProps {
  currentUid: string;
  currentName: string;
}

/** Cadastro de vídeos explicativos sobre a TYTO.club, a comunidade, e outros assuntos — visível a
 * qualquer Conselheiro, não escopado por país (a aba pública, `src/pages/Videos.tsx`, mostra a mesma
 * lista pra todo mundo). */
export default function VideoManagementPanel({ currentUid, currentName }: VideoManagementPanelProps) {
  const { showAlert, showConfirm } = useAlertModal();
  const [videos, setVideos] = useState<ExplainerVideo[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function reload() {
    setLoading(true);
    listExplainerVideos()
      .then(setVideos)
      .catch((error) => console.error('Erro ao carregar vídeos:', error))
      .finally(() => setLoading(false));
  }

  useEffect(reload, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await createExplainerVideo({ title, description, url, createdByUid: currentUid, createdByName: currentName });
      setTitle('');
      setDescription('');
      setUrl('');
      showAlert('Vídeo cadastrado — já aparece na aba Vídeos.', { type: 'success' });
      reload();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível cadastrar o vídeo.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(video: ExplainerVideo) {
    const confirmed = await showConfirm(`Remover o vídeo "${video.title}"?`, { confirmLabel: 'Remover', tone: 'danger' });
    if (!confirmed) return;
    setDeletingId(video.id);
    try {
      await deleteExplainerVideo(video.id);
      setVideos((prev) => prev.filter((v) => v.id !== video.id));
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível remover o vídeo.', { type: 'error' });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <Film className="w-4 h-4 text-cyan-400" />
        Vídeos Explicativos
      </h4>
      <p className="text-xs text-slate-500 mb-4">
        Vídeos sobre a TYTO.club, a comunidade, e outros assuntos — link do YouTube ou Vimeo. Aparecem pra todo mundo na aba Vídeos.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-2 mb-5">
        <input
          type="text"
          placeholder="Título do vídeo"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={busy}
          className="bg-black/50 border border-white/10 focus:border-cyan-500/50 rounded-lg text-sm text-white h-10 px-3 outline-none transition-all disabled:opacity-50"
        />
        <textarea
          placeholder="Descrição"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={busy}
          rows={2}
          className="bg-black/50 border border-white/10 focus:border-cyan-500/50 rounded-lg text-sm text-white px-3 py-2 outline-none transition-all disabled:opacity-50 resize-none"
        />
        <input
          type="url"
          placeholder="Link do vídeo (YouTube ou Vimeo)"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          disabled={busy}
          className="bg-black/50 border border-white/10 focus:border-cyan-500/50 rounded-lg text-sm text-white h-10 px-3 outline-none transition-all disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={busy || !title.trim() || !url.trim()}
          className="self-start bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 px-5 h-10 rounded-lg font-bold uppercase tracking-widest text-white text-xs flex items-center gap-2"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Cadastrar vídeo'}
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-slate-500 font-mono">Carregando...</p>
      ) : videos.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono">Nenhum vídeo cadastrado ainda.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {videos.map((video) => (
            <div key={video.id} className="bg-black/20 border border-white/5 rounded-lg p-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-200 truncate">{video.title}</p>
                <p className="text-[10px] text-slate-500 truncate">{video.description || video.url}</p>
              </div>
              <button
                type="button"
                disabled={deletingId === video.id}
                onClick={() => handleDelete(video)}
                title="Remover vídeo"
                className="shrink-0 p-2 text-slate-500 hover:text-red-400 transition-colors disabled:opacity-50"
              >
                {deletingId === video.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
