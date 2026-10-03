import { useEffect, useState } from 'react';
import { Film, Loader2, PlayCircle } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import { getVideoEmbedUrl, listExplainerVideos } from '../services/explainerVideoService';
import type { ExplainerVideo } from '../types/explainerVideo';

export default function VideosPage() {
  const [videos, setVideos] = useState<ExplainerVideo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listExplainerVideos()
      .then(setVideos)
      .catch((error) => console.error('Erro ao carregar vídeos:', error))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-cyan-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20" />

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="flex items-center gap-3 mb-2">
          <Film className="w-7 h-7 text-cyan-400" />
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
            Vídeos
          </h1>
        </div>
        <p className="text-sm text-slate-500 mb-8">
          Vídeos explicativos sobre a TYTO.club, a comunidade, e outros assuntos - cadastrados pelo Conselho.
        </p>

        {loading ? (
          <div className="flex items-center gap-2 text-sm text-slate-500 font-mono">
            <Loader2 className="w-4 h-4 animate-spin" /> Carregando...
          </div>
        ) : videos.length === 0 ? (
          <p className="text-sm text-slate-500 font-mono">Nenhum vídeo cadastrado ainda.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {videos.map((video) => {
              const embedUrl = getVideoEmbedUrl(video.url);
              return (
                <div key={video.id} className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 overflow-hidden flex flex-col">
                  <div className="aspect-video bg-black/60">
                    {embedUrl ? (
                      <iframe
                        src={embedUrl}
                        title={video.title}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <a
                        href={video.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-500 hover:text-cyan-400 transition-colors"
                      >
                        <PlayCircle className="w-10 h-10" />
                        <span className="text-xs font-bold uppercase tracking-widest">Assistir</span>
                      </a>
                    )}
                  </div>
                  <div className="p-4">
                    <p className="text-sm font-bold text-white mb-1">{video.title}</p>
                    {video.description && (
                      <p className="text-xs text-slate-500 whitespace-pre-line">{video.description}</p>
                    )}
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
