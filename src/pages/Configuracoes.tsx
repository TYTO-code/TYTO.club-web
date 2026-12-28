import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Settings, Check, FlaskConical, Palette, Languages, Loader2, Film, Flag, Volume2, VolumeX, Play, GraduationCap } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import Navbars from '../components/navbars.tsx';
import { useTheme } from '../hooks/useTheme';
import { useTranslation, type Locale } from '../hooks/useTranslation';
import { useAlertModal } from '../components/AlertModalProvider';
import EmailPreferencesSection from '../components/EmailPreferencesSection';
import BackgroundPicker from '../components/BackgroundPicker';
import AssistantsPanel from '../components/assistants/AssistantsPanel';
import { shouldOpenFromHash } from '../utils/tutorial';
import { TUTORIALS_HREF } from '../data/tutorials';
import { auth, db } from '../services/firebase';
import { useSound } from '../hooks/useSound';
import { SOUND_LABELS, SOUND_NAMES } from '../audio/types';
import { MEDIEVAL_NAV_OPTIONS } from '../utils/medievalNav';
import { useMyProjectBanners } from '../hooks/useMyProjectBanners';
import ProjectLogoEditor from '../components/project-dashboard/ProjectLogoEditor';

const LANGUAGES: { id: Locale; label: string }[] = [
  { id: 'pt', label: 'Português' },
  { id: 'en', label: 'English' },
  { id: 'es', label: 'Español' },
];

export default function ConfiguracoesPage({ userBackground }: { userBackground?: unknown }) {
  const { themeId, themes, setThemeId, medievalNav, setMedievalNav } = useTheme();
  const { locale, t } = useTranslation();
  const { showAlert } = useAlertModal();
  const sound = useSound();
  const [savingLocale, setSavingLocale] = useState<Locale | null>(null);
  const uid = auth.currentUser?.uid;
  const { banners } = useMyProjectBanners(uid);
  const ledProjects = banners.filter((banner) => banner.role === 'leader');

  const changeLanguage = async (next: Locale) => {
    const uid = auth.currentUser?.uid;
    if (!uid || next === locale) return;
    setSavingLocale(next);
    try {
      await updateDoc(doc(db, 'users', uid), { locale: next });
      // O idioma é lido uma vez ao carregar o app: recarregar aplica em todas as telas.
      window.location.reload();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível salvar o idioma.', { type: 'error' });
      setSavingLocale(null);
    }
  };

  // Links antigos (/configuracoes#tutorial, do menu de ajuda) levam à página de tutoriais.
  if (shouldOpenFromHash(window.location.hash)) return <Navigate to={TUTORIALS_HREF} replace />;

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-cyan-500/30">
      <div className="bg-grid-fade" />

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="w-full max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2.5 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400">
              <Settings className="w-6 h-6" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">Configurações</h1>
          </div>

          <section className="cmd-panel p-6 mb-6">
            <h2 className="cmd-label mb-4">
              <GraduationCap className="w-3.5 h-3.5" /> {t.tutorial.sectionTitle}
            </h2>
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <p className="flex-1 text-sm text-slate-400 leading-relaxed">{t.tutorial.sectionText}</p>
              <a
                href={TUTORIALS_HREF}
                className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold uppercase tracking-widest text-white transition-colors shrink-0"
              >
                <GraduationCap className="w-4 h-4" /> {t.tutorial.openButton}
              </a>
            </div>
          </section>

          <section data-tutorial="settings-theme" className="cmd-panel p-6">
            <h2 className="cmd-label mb-4">
              <Palette className="w-3.5 h-3.5" /> Tema
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {themes.map((option) => {
                const active = option.id === themeId;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setThemeId(option.id)}
                    className={`text-left p-4 rounded-xl border transition-all ${
                      active
                        ? 'border-violet-500/50 bg-violet-500/[0.06]'
                        : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/20 shrink-0"
                          style={{ backgroundColor: `rgb(${option.colors.accent})` }}
                        />
                        <span className="text-sm font-bold text-white truncate">{option.name}</span>
                      </div>
                      {active ? (
                        <Check className="w-4 h-4 text-violet-400 shrink-0" />
                      ) : option.status === 'draft' ? (
                        <FlaskConical className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                      ) : null}
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{option.description}</p>
                    {option.status === 'draft' && (
                      <span className="inline-block mt-2 text-[9px] font-mono uppercase tracking-widest text-amber-400/80 bg-amber-500/10 border border-amber-500/20 rounded px-1.5 py-0.5">
                        Rascunho
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {themeId === 'medieval' && (
              <div data-tutorial="settings-medieval-nav" className="pt-5">
                <h3 className="cmd-label mb-3">Barra do topo</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {MEDIEVAL_NAV_OPTIONS.map((option) => {
                    const active = option.id === medievalNav;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setMedievalNav(option.id)}
                        className={`text-left p-4 rounded-xl border transition-all ${
                          active
                            ? 'border-violet-500/50 bg-violet-500/[0.06]'
                            : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-sm font-bold text-white">{option.name}</span>
                          {active && <Check className="w-4 h-4 text-violet-400 shrink-0" />}
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">{option.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <p className="text-[11px] text-slate-500 pt-4">
              A escolha fica salva neste navegador. Páginas em rascunho ainda não têm paleta final — a prévia
              completa fica em Developer Tools.
            </p>
          </section>

          {uid && ledProjects.length > 0 && (
            <section data-tutorial="settings-project-logos" className="cmd-panel p-6 mt-6">
              <h2 className="cmd-label mb-2">
                <Flag className="w-3.5 h-3.5" /> {t.dashboard.projectLogos}
              </h2>
              <p className="text-[11px] text-slate-500 mb-4">{t.dashboard.projectLogoHint}</p>
              {ledProjects.map((project) => (
                <ProjectLogoEditor
                  key={project.id}
                  projectId={project.id}
                  projectTitle={project.title}
                  leaderUid={uid}
                  currentLogo={project.logoUrl}
                />
              ))}
            </section>
          )}

          {uid && (
            <section className="cmd-panel p-6 mt-6">
              <AssistantsPanel />
            </section>
          )}

          <section data-tutorial="settings-background" className="cmd-panel p-6 mt-6">
            <BackgroundPicker saved={userBackground} />
          </section>

          <section data-tutorial="settings-language" className="cmd-panel p-6 mt-6">
            <h2 className="cmd-label mb-4">
              <Languages className="w-3.5 h-3.5" /> Idioma
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {LANGUAGES.map((option) => {
                const active = option.id === locale;
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={savingLocale !== null}
                    onClick={() => void changeLanguage(option.id)}
                    className={`flex items-center justify-between p-4 rounded-xl border text-sm font-bold text-white transition-all disabled:opacity-60 ${
                      active
                        ? 'border-violet-500/50 bg-violet-500/[0.06]'
                        : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                    }`}
                  >
                    {option.label}
                    {savingLocale === option.id ? (
                      <Loader2 className="w-4 h-4 animate-spin text-violet-400" />
                    ) : active ? (
                      <Check className="w-4 h-4 text-violet-400" />
                    ) : null}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-500 pt-4">
              Salvo na sua conta. A página recarrega para aplicar o idioma em todas as telas.
            </p>
          </section>

          <section data-tutorial="settings-sounds" className="cmd-panel p-6 mt-6">
            <h2 className="cmd-label mb-4">
              {sound.settings.enabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />} Sons
            </h2>

            <label className="flex items-center justify-between gap-4 py-2 cursor-pointer">
              <span>
                <span className="block text-sm font-bold text-white">Ativar sons</span>
                <span className="block text-[11px] text-slate-500">Efeitos sonoros da interface. Desligado por padrão.</span>
              </span>
              <input
                type="checkbox"
                checked={sound.settings.enabled}
                onChange={(e) => {
                  sound.update({ enabled: e.target.checked });
                  if (e.target.checked) sound.play('boot', { force: true });
                }}
                className="h-5 w-5 accent-violet-500 cursor-pointer shrink-0"
              />
            </label>

            <label className={`flex items-center justify-between gap-4 py-2 cursor-pointer ${sound.settings.enabled ? '' : 'opacity-50'}`}>
              <span>
                <span className="block text-sm font-bold text-white">Sons de interface</span>
                <span className="block text-[11px] text-slate-500">Hover, clique e abrir/fechar painéis. Sem isto, só tocam os sons de eventos.</span>
              </span>
              <input
                type="checkbox"
                checked={sound.settings.interfaceSounds}
                disabled={!sound.settings.enabled}
                onChange={(e) => sound.update({ interfaceSounds: e.target.checked })}
                className="h-5 w-5 accent-violet-500 cursor-pointer shrink-0"
              />
            </label>

            <div className={`py-3 ${sound.settings.enabled ? '' : 'opacity-50'}`}>
              <label htmlFor="sound-volume" className="flex items-center justify-between text-sm font-bold text-white mb-2">
                Volume <span className="font-mono text-xs text-slate-400">{Math.round(sound.settings.volume * 100)}%</span>
              </label>
              <input
                id="sound-volume"
                type="range"
                min={0}
                max={100}
                value={Math.round(sound.settings.volume * 100)}
                disabled={!sound.settings.enabled}
                onChange={(e) => sound.update({ volume: Number(e.target.value) / 100 })}
                onPointerUp={() => sound.play('click', { force: true })}
                className="w-full accent-violet-500"
              />
            </div>

            <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mt-2 mb-3">
              Ouvir e ajustar cada som — pacote {sound.pack.name}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {SOUND_NAMES.map((name) => {
                const muted = sound.settings.mutedSounds.includes(name);
                return (
                  <div
                    key={name}
                    className={`flex items-stretch rounded-lg border border-white/10 bg-white/[0.02] transition-opacity ${muted ? 'opacity-60' : ''}`}
                  >
                    <button
                      type="button"
                      onClick={() => sound.play(name, { force: true })}
                      title={SOUND_LABELS[name].description}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left px-3 py-2.5 rounded-l-lg hover:bg-violet-500/[0.06] text-sm font-bold text-white transition-colors"
                    >
                      <Play className="w-3.5 h-3.5 text-violet-400 shrink-0" aria-hidden="true" />
                      <span className="truncate">{SOUND_LABELS[name].label}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => sound.toggleMuted(name)}
                      aria-pressed={muted}
                      aria-label={`${muted ? 'Ativar' : 'Silenciar'} o som ${SOUND_LABELS[name].label}`}
                      title={muted ? 'Silenciado — clique para ativar' : 'Clique para silenciar só este som'}
                      className="flex w-10 shrink-0 items-center justify-center rounded-r-lg border-l border-white/10 text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                    >
                      {muted ? <VolumeX className="w-4 h-4 text-rose-300" aria-hidden="true" /> : <Volume2 className="w-4 h-4" aria-hidden="true" />}
                    </button>
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-500 pt-4">
              Toque no nome para ouvir; o alto-falante ao lado silencia só aquele som. Os sons são gerados no próprio navegador (nenhum arquivo é baixado). A escolha fica salva neste navegador.
            </p>
          </section>

          <section data-tutorial="settings-email" className="cmd-panel p-6 mt-6">
            <EmailPreferencesSection />
          </section>

          <section className="cmd-panel p-6 mt-6">
            <h2 className="cmd-label mb-4">
              Mais opções
            </h2>
            <a
              href="/videos"
              className="flex items-center gap-3 text-slate-300 hover:text-cyan-400 hover:bg-white/5 transition-colors text-sm font-bold uppercase tracking-widest px-3 py-2.5 rounded-lg"
            >
              <Film className="w-4 h-4" />
              Vídeos
            </a>
          </section>
        </div>
      </main>

    </div>
  );
}
