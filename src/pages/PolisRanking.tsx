import { AlertTriangle, BadgeCheck, Globe2, Landmark, Loader2, Trophy } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import { usePolisIPPRanking } from '../hooks/usePolisIPPRanking';
import { useReinoIPR } from '../hooks/useReinoIPR';
import { useReinoStatus } from '../hooks/useReinoStatus';
import { useCompanyTierRatification } from '../hooks/useCompanyTierRatification';
import { useCountryOptions } from '../hooks/useCountryOptions';

export default function PolisRankingPage() {
  const COUNTRY_OPTIONS = useCountryOptions();
  const { rankings, loading } = usePolisIPPRanking();
  const coveredWeight = rankings[0]?.ipp.coveredWeight ?? 0;
  const { entries: iprEntries, loading: loadingIpr } = useReinoIPR();
  const { statuses: reinoStatuses } = useReinoStatus();
  const { config: tierConfig } = useCompanyTierRatification();

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-amber-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20" />

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="flex items-center gap-3 mb-2">
          <Trophy className="w-7 h-7 text-amber-400" />
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
            Ranking de Prosperidade das Polis
          </h1>
        </div>
        <a href="/mapa-polis" className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-300 hover:text-amber-200">
          <Globe2 className="w-4 h-4" aria-hidden="true" /> Ver no mapa
        </a>
        <p className="text-sm text-slate-500 mb-6">
          Índice de Prosperidade da Polis (IPP) - pública, tempo real, sem depender de nenhuma
          publicação do Conselho (<span className="font-mono">docs/ADMINISTRACAO_POLIS.md</span> Art. 9º §5º).
        </p>

        <div className="bg-amber-500/[0.06] border border-amber-500/20 rounded-xl p-5 mb-8 flex gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-amber-300 font-bold mb-1">
              Placar parcial - cobre {coveredWeight} de 100 pontos de peso oficial
            </p>
            <p className="text-xs text-slate-400">
              O IPP oficial soma 6 sub-índices (Art. 9º §2º); hoje só "Qualidade da mediação" e
              "Pontualidade da prestação de contas" têm dado real disponível (esta última só depois
              da Polis completar seu primeiro semestre). Os outros quatro aparecem marcados como
              indisponíveis em vez de estimados, pra não fabricar um número que pareça oficial -
              este índice ainda não foi ratificado (Art. 9º §6º) e não deve disparar nenhum bônus
              automático enquanto isso.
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
                <div key={entry.id} className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-5 flex flex-col sm:flex-row sm:items-center gap-4">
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
                        {sub.label} {sub.available ? `· ${sub.score?.toFixed(0)}` : '· -'}
                      </span>
                    ))}
                  </div>

                  <div className="text-right shrink-0 sm:w-28">
                    {entry.ipp.partialScore === null ? (
                      <p className="text-xs text-slate-500 font-mono">sem dado</p>
                    ) : (
                      <>
                        <p className="neon-text-magenta text-xl font-black font-mono">{entry.ipp.partialScore.toFixed(1)}</p>
                        <p className="text-[9px] uppercase tracking-widest text-slate-600">placar parcial</p>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center gap-3 mt-16 mb-2">
          <Landmark className="w-6 h-6 text-cyan-400" />
          <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white">
            Índice de Prosperidade Régia (IPR)
          </h2>
        </div>
        <p className="text-sm text-slate-500 mb-6">
          Comparativo lado a lado entre reinos - não é ranking competitivo aberto como o das Polis
          acima (<span className="font-mono">docs/ADMINISTRACAO_REINO.md</span> Art. 8º §2º). Sinal
          informativo pro Dominatium, nunca gatilho automático.
        </p>

        <div className="bg-cyan-500/[0.06] border border-cyan-500/20 rounded-xl p-5 mb-8 flex gap-3">
          {tierConfig.ratified ? <BadgeCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" /> : <AlertTriangle className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />}
          <p className="text-xs text-slate-400">
            O IPR oficial soma IPT + ARR agregado (Art. 8º §1º) - exibidos separados abaixo (unidades
            diferentes, uma soma literal não teria leitura útil). O IPT usado (`utils/companyTier.ts`)
            é{' '}
            {tierConfig.ratified ? (
              <span className="text-emerald-400">ratificado pelo plenário do Dominatium</span>
            ) : (
              <>
                uma proposta v1 <span className="text-amber-400">não ratificada pelo Dominatium</span>
              </>
            )}
            , já que <span className="font-mono">docs/CMT_DASHBOARD.md</span>, citado como fonte oficial
            em toda a Carta, nunca foi escrito neste repositório.
          </p>
        </div>

        {loadingIpr ? (
          <div className="flex items-center gap-2 text-sm text-slate-500 font-mono">
            <Loader2 className="w-4 h-4 animate-spin" /> Carregando...
          </div>
        ) : iprEntries.length === 0 ? (
          <p className="text-sm text-slate-500 font-mono">Nenhum reino com Projetos atribuídos ainda.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {iprEntries.map((entry) => (
              <div key={entry.countryCode} className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-5">
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-sm font-bold text-white">
                    {COUNTRY_OPTIONS.find((option) => option.code === entry.countryCode)?.label ?? entry.countryCode}
                  </p>
                  {reinoStatuses[entry.countryCode]?.isColonia && (
                    <span className="text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300">
                      Colônia
                    </span>
                  )}
                </div>
                <p className="text-xl font-black text-cyan-400 font-mono">R$ {entry.arrAgregado.toLocaleString('pt-BR')}</p>
                <p className="text-[10px] uppercase tracking-widest text-slate-600 mb-2">ARR agregado · {entry.projectCount} projeto(s)</p>
                <p className="neon-text text-lg font-black font-mono">{entry.iptAgregado.toLocaleString('pt-BR')}</p>
                <p className="text-[10px] uppercase tracking-widest text-slate-600">IPT agregado (v1) · {entry.projectsWithIpt}/{entry.projectCount} com dado</p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
