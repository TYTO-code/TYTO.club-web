import { useEffect, useMemo, useState } from 'react';
import { Film, Loader2, PlayCircle } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import AudienceBadge from '../components/videos/AudienceBadge';
import { listRoleVideos } from '../services/roleVideoService';
import {
  AUDIENCE_LABELS,
  audiencesPresent,
  filterByAudience,
  safeExternalUrl,
  type RoleVideo,
  type VideoAudience,
} from '../utils/roleVideos';

/**
 * Vídeos da TYTO. A lista vem da API já filtrada pelo cargo de quem está logado (Todos, Tribunos,
 * Conselheiros, Rex — em escada); vídeo fora do cargo nem chega ao navegador.
 */
export default function VideosPage() {
  const [videos, setVideos] = useState<RoleVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<VideoAudience | null>(null);

  useEffect(() => {
    listRoleVideos()
      .then((list) => setVideos(list.videos))
      .catch((err) => setError(err instanceof Error ? err.message : 'Não foi possível carregar os vídeos.'))
      .finally(() => setLoading(false));
  }, []);

  const present = useMemo(() => audiencesPresent(videos), [videos]);
  const shown = filterByAudience(videos, filter);

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-cyan-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20" />

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="flex items-center gap-3 mb-2">
          <Film className="w-7 h-7 text-cyan-400" />
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">Vídeos</h1>
        </div>
        <p className="text-sm text-slate-500 mb-6">
          Vídeos sobre a TYTO.club, a comunidade e o governo do reino, cadastrados pelo Conselho. Alguns são só para
          Tribunos, Conselheiros ou Rex: você vê os do seu cargo e os abertos a todos.
        </p>

        {present.length > 1 && (
          <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Filtrar por público">
            {[null, ...present].map((audience) => (
              <button
                key={audience ?? 'all'}
                type="button"
                onClick={() => setFilter(audience)}
                aria-pressed={filter === audience}
                className={`px-3 h-8 rounded-lg border text-[11px] font-bold uppercase tracking-widest transition-colors ${
                  filter === audience
                    ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-300'
                    : 'border-white/10 text-slate-500 hover:text-slate-300'
                }`}
              >
                {audience ? AUDIENCE_LABELS[audience].label : 'Todos os meus'}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="flex items-center gap-2 text-sm text-slate-500 font-mono">
            <Loader2 className="w-4 h-4 animate-spin" /> Carregando...
          </div>
        ) : error ? (
          <p className="text-sm text-rose-400">{error}</p>
        ) : shown.length === 0 ? (
          <p className="text-sm text-slate-500 font-mono">Nenhum vídeo para você ainda.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {shown.map((video) => {
              const link = safeExternalUrl(video.url);
              return (
                <div key={video.id} className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 overflow-hidden flex flex-col">
                  <div className="aspect-video bg-black/60">
                    {video.embedUrl ? (
                      <iframe
                        src={video.embedUrl}
                        title={video.title}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                      />
                    ) : link ? (
                      <a
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-500 hover:text-cyan-400 transition-colors"
                      >
                        <PlayCircle className="w-10 h-10" />
                        <span className="text-xs font-bold uppercase tracking-widest">Assistir</span>
                      </a>
                    ) : null}
                  </div>
                  <div className="p-4 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-white">{video.title}</p>
                      <AudienceBadge audience={video.audience} />
                    </div>
                    {video.description && <p className="text-xs text-slate-500 whitespace-pre-line">{video.description}</p>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
