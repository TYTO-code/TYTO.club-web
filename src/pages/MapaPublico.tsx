import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe2, Loader2 } from 'lucide-react';
import PolisGlobe from '../components/map/PolisGlobe';
import { API_URL } from '../services/api';
import { parsePublicLinks, parsePublicPoints, publicLinkEffects, publicMarkers, type PublicPoint } from '../utils/publicMap';

const noop = () => {};

/**
 * Mapa público (sem login): só pontos onde a TYTO tem membros. Sem nomes, contagens, cartão, lista nem
 * localização exata — a API já entrega as posições arredondadas (~110 km) e sem repetição.
 */
export default function MapaPublicoPage() {
  const [points, setPoints] = useState<PublicPoint[] | null>(null);
  const [lines, setLines] = useState<ReturnType<typeof parsePublicLinks>>([]);
  const [failed, setFailed] = useState(false);
  const [since] = useState(() => Date.now());

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_URL}/api/public/mapa`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((body) => {
        setPoints(parsePublicPoints(body));
        setLines(parsePublicLinks(body));
      })
      .catch((failure) => {
        if (controller.signal.aborted) return;
        console.error('Erro ao carregar o mapa público:', failure);
        setFailed(true);
      });
    return () => controller.abort();
  }, []);

  const markers = useMemo(() => publicMarkers(points ?? []), [points]);
  const effects = useMemo(() => publicLinkEffects(lines, since), [lines, since]);

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans">
      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <header className="mb-4">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-amber-300">TYTO · Presença global</p>
          <h1 className="flex items-center gap-3 text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
            <Globe2 className="w-7 h-7 text-amber-400" aria-hidden="true" /> Onde a TYTO está
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-400">Cada ponto é uma região onde a TYTO tem membros; uma linha liga regiões que trabalham juntas em projetos.</p>
        </header>

        <section aria-label="Globo" className="relative h-[62vh] min-h-[360px] rounded-xl border border-cyan-500/15 bg-black/60 overflow-hidden">
          <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,rgba(120,220,255,0.06),transparent_65%)]" />
          {points === null && !failed && (
            <div role="status" className="absolute inset-0 flex items-center justify-center gap-2 text-xs font-mono text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> Carregando…
            </div>
          )}
          {failed && <p role="alert" className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">Não foi possível carregar o mapa agora.</p>}
          {points !== null && (
            <PolisGlobe
              markers={markers}
              effects={effects}
              selectedId={null}
              hoveredId={null}
              onHover={noop}
              onSelect={noop}
              ariaLabel="Globo com pontos nas regiões onde a TYTO tem membros e linhas entre as que têm projetos em comum."
            />
          )}
          <p className="absolute right-3 bottom-3 hidden sm:block text-[10px] font-mono uppercase tracking-widest text-slate-600 pointer-events-none">Arraste para girar</p>
        </section>

        <p className="mt-4 text-xs text-slate-500">
          As posições são aproximadas, de propósito. <Link to="/candidatura" className="text-amber-300 underline">Quer fazer parte?</Link>
        </p>
      </main>
    </div>
  );
}
