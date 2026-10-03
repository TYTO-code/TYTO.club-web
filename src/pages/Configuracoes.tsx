import { useState } from 'react';
import { Settings, Check, FlaskConical, Palette, Languages, Loader2, Film } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import Navbars from '../components/navbars.tsx';
import { useTheme } from '../hooks/useTheme';
import { useTranslation, type Locale } from '../hooks/useTranslation';
import { useAlertModal } from '../components/AlertModalProvider';
import EmailPreferencesSection from '../components/EmailPreferencesSection';
import { auth, db } from '../services/firebase';

const LANGUAGES: { id: Locale; label: string }[] = [
  { id: 'pt', label: 'Português' },
  { id: 'en', label: 'English' },
  { id: 'es', label: 'Español' },
];

export default function ConfiguracoesPage() {
  const { themeId, themes, setThemeId } = useTheme();
  const { locale } = useTranslation();
  const { showAlert } = useAlertModal();
  const [savingLocale, setSavingLocale] = useState<Locale | null>(null);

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

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-cyan-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20" />

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="w-full max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2.5 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400">
              <Settings className="w-6 h-6" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">Configurações</h1>
          </div>

          <section className="bg-white/[0.03] border border-white/10 rounded-2xl p-6">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">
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

            <p className="text-[11px] text-slate-500 pt-4">
              A escolha fica salva neste navegador. Páginas em rascunho ainda não têm paleta final — a prévia
              completa fica em Developer Tools.
            </p>
          </section>

          <section className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 mt-6">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">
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

          <section className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 mt-6">
            <EmailPreferencesSection />
          </section>

          <section className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 mt-6">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">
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
