import { AlertTriangle, Loader2, Trophy } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import { usePolisIPPRanking } from '../hooks/usePolisIPPRanking';
import { COUNTRY_OPTIONS } from '../constants/countries';

export default function PolisRankingPage() {
  const { rankings, loading } = usePolisIPPRanking();
  const coveredWeight = rankings[0]?.ipp.coveredWeight ?? 0;

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-amber-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20" />

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="flex items-center gap-3 mb-2">
          <Trophy className="w-7 h-7 text-amber-400" />
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
            Ranking de Prosperidade das Polis
          </h1>
        </div>
        <p className="text-sm text-slate-500 mb-6">
          Índice de Prosperidade da Polis (IPP) — pública, tempo real, sem depender de nenhuma
          publicação do Conselho (<span className="font-mono">docs/ADMINISTRACAO_POLIS.md</span> Art. 9º §5º).
        </p>

        <div className="bg-amber-500/[0.06] border border-amber-500/20 rounded-xl p-5 mb-8 flex gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-amber-300 font-bold mb-1">
              Placar parcial — cobre {coveredWeight} de 100 pontos de peso oficial
            </p>
            <p className="text-xs text-slate-400">
              O IPP oficial soma 6 sub-índices (Art. 9º §2º); hoje só "Qualidade da mediação" tem
              dado real disponível. Os outros cinco aparecem marcados como indisponíveis em vez de
              estimados, pra não fabricar um número que pareça oficial — este índice ainda não foi
              ratificado (Art. 9º §6º) e não deve disparar nenhum bônus automático enquanto isso.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 text-sm text-slate-500 font-mono">
            <Loader2 className="w-4 h-4 animate-spin" /> Carregando...
          </div>
        ) : rankings.length === 0 ? (
          <p className="text-sm text-slate-500 font-mono">Nenhuma Polis cadastrada ainda.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {rankings.map((entry, index) => {
              const countryLabel = COUNTRY_OPTIONS.find((option) => option.code === entry.countryCode)?.label ?? entry.countryCode;
              return (
                <div key={entry.id} className="bg-white/[0.03] border border-white/10 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex items-center gap-4 flex-1">
                    <span className="text-2xl font-black text-slate-600 w-8 text-center">{index + 1}º</span>
                    <div>
                      <p className="text-sm font-bold text-white">{entry.name}</p>
                      <p className="text-xs text-slate-500 font-mono">{countryLabel}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {entry.ipp.subIndices.map((sub) => (
                      <span
                        key={sub.key}
                        title={sub.available ? `${sub.label}: ${sub.score?.toFixed(0)}` : `${sub.label}: ${sub.unavailableReason ?? 'indisponível'}`}
                        className={`text-[9px] uppercase tracking-widest px-2 py-1 rounded-md border font-bold ${
                          sub.available
                            ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                            : 'text-slate-600 bg-slate-800/40 border-slate-700/40'
                        }`}
                      >
                        {sub.label} {sub.available ? `· ${sub.score?.toFixed(0)}` : '· —'}
                      </span>
                    ))}
                  </div>

                  <div className="text-right shrink-0 sm:w-28">
                    {entry.ipp.partialScore === null ? (
                      <p className="text-xs text-slate-500 font-mono">sem dado</p>
                    ) : (
                      <>
                        <p className="text-xl font-black text-amber-400 font-mono">{entry.ipp.partialScore.toFixed(1)}</p>
                        <p className="text-[9px] uppercase tracking-widest text-slate-600">placar parcial</p>
                      </>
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
