import { useEffect, useState } from 'react';
import { Download, Smartphone, ShieldCheck, RefreshCw } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import { getApkDownloadUrl, getLatestAppRelease } from '../services/appDownloadService';
import { detectPlatform, formatSize, type AppRelease } from '../utils/appDownload';

type State =
  | { kind: 'loading' }
  | { kind: 'ready'; release: AppRelease }
  | { kind: 'none' }
  | { kind: 'error'; message: string };

const STEPS = [
  'Toque em "Baixar para Android" neste celular.',
  'Abra o arquivo baixado. Se o Android pedir, permita "instalar apps desta fonte" para o navegador.',
  'Toque em "Instalar" e entre com a mesma conta do site.',
];

/** Download do app Android. A rota já exige login; a API só entrega o arquivo a quem está autenticado. */
export default function AppDownloadPage() {
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const platform = detectPlatform(typeof navigator === 'undefined' ? '' : navigator.userAgent);

  const fetchRelease = () =>
    getLatestAppRelease()
      .then((release) => setState(release ? { kind: 'ready', release } : { kind: 'none' }))
      .catch((e: unknown) => setState({ kind: 'error', message: e instanceof Error ? e.message : 'Download indisponível no momento.' }));
  const load = () => {
    setState({ kind: 'loading' });
    void fetchRelease();
  };
  useEffect(() => {
    void fetchRelease();
  }, []);

  const download = async () => {
    setDownloading(true);
    setDownloadError(null);
    try {
      window.location.assign(await getApkDownloadUrl());
    } catch (e) {
      setDownloadError(e instanceof Error ? e.message : 'Download indisponível no momento.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <Navbars />
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-28">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-tyto-violet">App TYTO</p>
        <h1 className="mt-2 text-3xl font-black uppercase tracking-tight text-white">O clube no celular</h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          Perfil e patente, missões, duelos, Dracmas, mapa das Pólis, eleições e avisos, com a mesma conta do site.
          Exclusivo para membros: o download só funciona com você logado.
        </p>

        <section className="mt-8 rounded-xl border border-white/10 bg-white/[0.03] p-6" aria-live="polite">
          {state.kind === 'loading' && <p className="text-sm text-slate-400">Procurando a versão mais recente…</p>}

          {state.kind === 'ready' && (
            <>
              <div className="flex items-center gap-3">
                <Smartphone className="text-tyto-violet" size={22} aria-hidden="true" />
                <div>
                  <p className="text-lg font-black text-white">Versão {state.release.versionName}</p>
                  <p className="font-mono text-[11px] text-slate-500">
                    build {state.release.versionCode}
                    {state.release.sizeBytes > 0 && ` · ${formatSize(state.release.sizeBytes)}`}
                  </p>
                </div>
              </div>
              {state.release.notes && <p className="mt-4 whitespace-pre-line text-sm text-slate-400">{state.release.notes}</p>}
              <button
                type="button"
                onClick={download}
                disabled={downloading}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 px-5 py-3 text-xs font-black uppercase tracking-widest text-white transition-colors hover:bg-violet-500 disabled:opacity-60 sm:w-auto"
              >
                <Download size={16} aria-hidden="true" />
                {downloading ? 'Preparando…' : 'Baixar para Android'}
              </button>
              {downloadError && <p className="mt-3 text-sm text-rose-400" role="alert">{downloadError}</p>}
              {platform === 'ios' && (
                <p className="mt-4 text-sm text-amber-300">
                  Este aparelho é um iPhone ou iPad. Por enquanto o app existe só para Android.
                </p>
              )}
              {platform === 'other' && (
                <p className="mt-4 text-sm text-slate-500">
                  Dica: abra esta página no celular Android para baixar direto nele.
                </p>
              )}
            </>
          )}

          {state.kind === 'none' && (
            <p className="text-sm text-slate-400">Ainda não há uma versão publicada. Volte em breve.</p>
          )}

          {state.kind === 'error' && (
            <div>
              <p className="text-sm text-rose-400" role="alert">{state.message}</p>
              <button
                type="button"
                onClick={load}
                className="mt-4 inline-flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-slate-300 transition-colors hover:border-violet-400 hover:text-white"
              >
                <RefreshCw size={14} aria-hidden="true" />
                Tentar de novo
              </button>
            </div>
          )}
        </section>

        <section className="mt-8">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.3em] text-slate-500">Como instalar</h2>
          <ol className="mt-3 space-y-3">
            {STEPS.map((step, i) => (
              <li key={step} className="flex gap-3 text-sm text-slate-300">
                <span className="font-mono text-tyto-violet">{i + 1}.</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-6 flex items-start gap-2 text-sm text-slate-400">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-emerald-400" aria-hidden="true" />
            <span>Depois de instalado, o app avisa quando houver versão nova e se atualiza com um toque.</span>
          </p>
        </section>
      </main>
    </div>
  );
}
