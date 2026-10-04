import { Shield } from 'lucide-react';
import { specialRolesData, type SpecialRoleAccent } from '../types/specialRoles';
import Navbars from '../components/navbars';
import { useTranslation } from '../hooks/useTranslation';

const ACCENT_PANEL: Record<SpecialRoleAccent, string> = {
  amber: 'hud-panel-amber',
  red: 'hud-panel-red',
  emerald: 'hud-panel-emerald',
  violet: 'hud-panel-violet',
};

const ACCENT_LABEL: Record<SpecialRoleAccent, string> = {
  amber: 'text-amber-400',
  red: 'text-red-400',
  emerald: 'text-emerald-400',
  violet: 'text-violet-400',
};

const ACCENT_SUBTITLE: Record<SpecialRoleAccent, string> = {
  amber: 'text-amber-200/70',
  red: 'text-red-200/70',
  emerald: 'text-emerald-200/70',
  violet: 'text-violet-200/70',
};

export default function SpecialRoles() {
  const { t } = useTranslation();

  return (
    <div className="w-full min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-amber-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20" />

      <Navbars />

      <main className="container mx-auto px-4 py-12 max-w-6xl space-y-14 relative">
        {/* Header */}
        <header className="max-w-3xl">
          <p className="hud-label text-amber-400 mb-3 neon-flicker">Carta Institucional - Cargos Reconhecidos</p>
          <div className="flex items-center gap-4 mb-3">
            <Shield className="w-9 h-9 sm:w-10 sm:h-10 text-amber-400 shrink-0" />
            <h1
              className="glitch-text text-3xl sm:text-5xl font-black uppercase tracking-tight text-white leading-none"
              data-text={t.specialRoles.title}
            >
              {t.specialRoles.title}
            </h1>
          </div>
          <div className="holo-divider mb-5 max-w-md" />
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">{t.specialRoles.description}</p>
        </header>

        {/* Grid de Cargos */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {specialRolesData.map((cargo) => {
            const isPraetorian = cargo.id === 'praetorian';
            const panelClass = cargo.accent ? ACCENT_PANEL[cargo.accent] : undefined;
            const labelClass = cargo.accent ? ACCENT_LABEL[cargo.accent] : 'text-orange-400';
            const subtitleClass = cargo.accent ? ACCENT_SUBTITLE[cargo.accent] : 'text-orange-200/70';

            return (
              <div
                key={cargo.id}
                className={`${isPraetorian ? 'armored-panel' : panelClass} p-6 flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center gap-4 mb-5">
                    <div className="rivet-corners w-14 h-14 bg-slate-950/70 flex items-center justify-center border border-white/10 text-2xl shrink-0">
                      {cargo.badge}
                    </div>
                    <div>
                      <p className={`hud-label ${labelClass} mb-1`}>{cargo.translation}</p>
                      <h2
                        className="glitch-text text-xl sm:text-2xl font-black uppercase tracking-tight text-white leading-tight"
                        data-text={cargo.title}
                      >
                        {cargo.title}
                      </h2>
                      <p className={`text-xs italic mt-0.5 ${subtitleClass}`}>{cargo.subtitle}</p>
                    </div>
                  </div>

                  <p className="text-sm text-slate-300 leading-relaxed">{cargo.description}</p>

                  <div className="holo-divider my-5 opacity-60" />

                  <div className="space-y-4">
                    <div>
                      <p className="hud-label text-slate-500 mb-1">O Papel</p>
                      <p className="text-sm text-slate-300">{cargo.role}</p>
                    </div>
                    <div>
                      <p className="hud-label text-slate-500 mb-1">Quem São</p>
                      <p className="text-sm text-slate-300">{cargo.whoAreThey}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-mono bg-black/40 px-3 py-2 border border-white/10">
                    <span className="hud-label text-slate-600 shrink-0">Lema</span>
                    <span className="neon-text italic font-semibold truncate">{cargo.motto}</span>
                  </div>
                  <div className="text-xs bg-black/20 p-3 border border-white/5">
                    <p className="hud-label text-slate-500 mb-1">Como Ingressar</p>
                    <p className="text-slate-400">{cargo.howToJoin}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* Matriz Comparativa */}
        <section className="hud-panel-cyan p-6">
          <p className="hud-label text-cyan-400 mb-1">Referência Cruzada</p>
          <h3 className="text-lg font-black uppercase tracking-tight text-white mb-3">Matriz de Alinhamento</h3>
          <div className="holo-divider mb-5 opacity-60" />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse min-w-[900px]">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-widest text-slate-500 border-b border-white/10">
                  <th className="py-3 pr-4 font-bold bg-black/40 sticky left-0 z-10">Característica</th>
                  {specialRolesData.map((cargo) => (
                    <th key={cargo.id} className="py-3 px-4 font-bold text-slate-300 whitespace-nowrap">
                      {cargo.badge} {cargo.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                <tr>
                  <td className="py-4 pr-4 font-mono text-[10px] uppercase tracking-widest text-slate-500 bg-black/40 sticky left-0 z-10">Foco</td>
                  {specialRolesData.map((cargo) => (
                    <td key={cargo.id} className="py-4 px-4 text-xs text-slate-400">{cargo.focus}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-4 pr-4 font-mono text-[10px] uppercase tracking-widest text-slate-500 bg-black/40 sticky left-0 z-10">Perfil</td>
                  {specialRolesData.map((cargo) => (
                    <td key={cargo.id} className="py-4 px-4 text-xs text-slate-400">{cargo.profile}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-4 pr-4 font-mono text-[10px] uppercase tracking-widest text-slate-500 bg-black/40 sticky left-0 z-10">Atividade Core</td>
                  {specialRolesData.map((cargo) => (
                    <td key={cargo.id} className="py-4 px-4 text-xs text-slate-400">{cargo.coreActivity}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Manifesto */}
        <footer className="text-center max-w-xl mx-auto pt-8">
          <div className="holo-divider mb-6 mx-auto max-w-xs" />
          <p className="hud-label text-slate-600 justify-center mb-2">Carta Institucional</p>
          <p className="neon-text-magenta text-sm font-bold uppercase tracking-wide">
            "Grandes poderes trazem grandes responsabilidades."
          </p>
          <p className="text-sm text-slate-500 mt-3">
            A evolução é constante. Prepare-se, estude e conquiste seu lugar na história do clube.
          </p>
        </footer>
      </main>
    </div>
  );
}
