import { useEffect, useState } from 'react';
import Navbars from '../components/navbars';
import { useTranslation } from '../hooks/useTranslation';
import { getLeaderProjects, getMyGemeo } from '../services/gemeoService';
import type { LeaderProject, MyGemeo } from '../types/gemeo';
import { formatHours, missingForForecast, weeklyTotal } from '../utils/gemeo';

/*
 * "Meu gêmeo": só o gêmeo do próprio membro (a API decide pelo ID token; aqui nunca há uid).
 * Mostra o que é medido e por quê (legítimo interesse, LGPD). "Dados insuficientes" vem da API:
 * sem histórico mínimo não há previsão nenhuma.
 */

const LEVEL_TONE: Record<string, string> = {
  ok: 'text-emerald-300',
  atencao: 'text-amber-300',
  alerta: 'text-orange-300',
  risco: 'text-rose-300',
};

function Stat({ label, value, tone }: { label: string; value: string | number; tone?: string }) {
  return (
    <div className="cmd-card p-4">
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-black ${tone ?? 'text-white'}`}>{value}</p>
    </div>
  );
}

export default function MeuGemeo() {
  const { t } = useTranslation();
  const g = t.gemeo;
  const [data, setData] = useState<MyGemeo | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'unavailable' | 'error'>('loading');
  const [error, setError] = useState('');
  const [leading, setLeading] = useState<LeaderProject[]>([]);

  useEffect(() => {
    let alive = true;
    getMyGemeo()
      .then((result) => {
        if (!alive) return;
        setData(result);
        setState(result ? 'ready' : 'unavailable');
      })
      .catch((e: Error) => {
        if (!alive) return;
        setError(e.message);
        setState('error');
      });
    getLeaderProjects()
      .then((list) => alive && setLeading(list))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const m = data?.gemeo;
  const missing = data ? missingForForecast(data) : 0;

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-violet-500/30">
      <Navbars />
      <main className="container mx-auto px-4 py-10 max-w-4xl space-y-6">
        <header className="max-w-2xl">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-violet-300">{g.kicker}</p>
          <h1 className="text-3xl font-black uppercase tracking-tight text-white">{g.title}</h1>
          <p className="mt-1 text-sm text-slate-400">{g.subtitle}</p>
        </header>

        {state === 'loading' && <p className="text-sm text-slate-400">{g.loading}</p>}
        {state === 'unavailable' && <p className="cmd-card p-6 text-sm text-slate-400">{g.unavailable}</p>}
        {state === 'error' && <p className="cmd-card p-6 text-sm text-rose-300">{error}</p>}

        {state === 'ready' && data && m && (
          <>
            <section className="grid grid-cols-2 gap-3 md:grid-cols-3">
              <Stat label={g.inProgress} value={m.emAndamento} />
              <Stat label={g.dueSoon} value={m.prazosProximos} />
              <Stat label={g.late} value={m.atrasadas} tone={m.atrasadas > 0 ? 'text-rose-300' : undefined} />
              <Stat label={g.deliveries} value={weeklyTotal(m)} />
              <Stat label={g.avgTime} value={formatHours(m.tempoMedioHoras)} />
              <Stat label={g.missions} value={m.missoesPegas} />
              {m.sobrecarga && m.semanasDeCarga !== null && m.semanasDeCarga !== undefined && (
                <Stat
                  label={g.workload}
                  value={`${m.semanasDeCarga} ${g.weeks} · ${g.loadLevels[m.sobrecarga]}`}
                  tone={m.sobrecarga === 'alta' ? 'text-rose-300' : undefined}
                />
              )}
            </section>

            <section className="cmd-card p-5 space-y-2">
              <p className="text-sm text-slate-300">
                <span className="text-slate-500">{g.lastActivity}: </span>
                {m.ultimaAtividadeAt
                  ? new Date(m.ultimaAtividadeAt).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })
                  : g.never}
              </p>
              <p className="text-sm text-slate-300">
                <span className="text-slate-500">{g.daysIdle}: </span>
                {m.diasSemAtividade === null ? (
                  g.noOpen
                ) : (
                  <span className={LEVEL_TONE[m.nivel]}>
                    {m.diasSemAtividade} · {g.levels[m.nivel]}
                  </span>
                )}
              </p>
              <p className={`text-sm ${m.dadosSuficientes ? 'text-emerald-300' : 'text-amber-300'}`}>
                {m.dadosSuficientes ? g.enough : `${g.notEnough}. ${g.notEnoughHelp.replace('{n}', String(missing))}`}
              </p>
            </section>

            {leading.length > 0 && (
              <section className="cmd-card p-5 space-y-3">
                <h2 className="text-sm font-black uppercase tracking-widest text-white">{g.leaderTitle}</h2>
                <p className="text-xs text-slate-500">{g.leaderHelp}</p>
                {leading.map((p) => (
                  <div key={p.projeto.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-slate-300">
                    <p className="font-black text-white">{p.projeto.titulo}</p>
                    <p>
                      {p.abertas} {g.leaderOpen} ·{' '}
                      <span className={p.atrasadas > 0 ? 'text-rose-300' : undefined}>
                        {p.atrasadas} {g.leaderLate}
                      </span>{' '}
                      · {p.prazosProximos} {g.leaderDue}
                    </p>
                    <p className="text-slate-400">
                      {p.previsao
                        ? g.leaderForecast
                            .replace('{a}', new Date(p.previsao.dataEstimada).toLocaleDateString())
                            .replace('{b}', new Date(p.previsao.dataCautelosa).toLocaleDateString())
                        : g.leaderNoForecast}
                    </p>
                  </div>
                ))}
              </section>
            )}

            <section className="cmd-card p-5 space-y-3">
              <h2 className="text-sm font-black uppercase tracking-widest text-white">{g.noteTitle}</h2>
              {(
                [
                  [g.measured, data.aviso.oQueEMedido],
                  [g.notMeasured, data.aviso.oQueNaoEMedido],
                  [g.why, data.aviso.porQue],
                  [g.whoSees, data.aviso.quemVe],
                  [g.rights, data.aviso.seusDireitos],
                ] as const
              ).map(([title, text]) => (
                <div key={title}>
                  <p className="text-[10px] font-black uppercase tracking-widest text-violet-300">{title}</p>
                  <p className="text-sm text-slate-300">{text}</p>
                </div>
              ))}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
