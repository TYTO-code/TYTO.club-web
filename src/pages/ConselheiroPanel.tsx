import { Landmark, ShieldOff, Trophy, Vote } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import CouncilCompositionPanel from '../components/council/CouncilCompositionPanel';
import PolisManagementPanel from '../components/council/PolisManagementPanel';
import DisputeVotingQueue from '../components/council/DisputeVotingQueue';
import PolisBudgetApprovalQueue from '../components/PolisBudgetApprovalQueue';
import PolisCouncilRequestApprovalQueue from '../components/PolisCouncilRequestApprovalQueue';
import PolisMediationContestQueue from '../components/PolisMediationContestQueue';
import { COUNTRY_OPTIONS } from '../constants/countries';

interface ConselheiroPanelProps {
  userData: { uid?: string; id?: string; name?: string; admin?: boolean; conselheiro?: boolean; dominatium?: boolean; countryCode?: string };
}

export default function ConselheiroPanel({ userData }: ConselheiroPanelProps) {
  const uid = userData?.uid || userData?.id;
  const isConselheiro = userData?.conselheiro === true;
  const isRex = userData?.dominatium === true;
  const isAdmin = userData?.admin === true;
  const hasAccess = isConselheiro || isAdmin;
  const countryLabel = userData?.countryCode
    ? COUNTRY_OPTIONS.find((option) => option.code === userData.countryCode)?.label ?? userData.countryCode
    : null;

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-red-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20" />

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="flex items-center gap-3 mb-2">
          <Landmark className="w-7 h-7 text-red-400" />
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
            Painel do Conselheiro
          </h1>
        </div>
        <p className="text-sm text-slate-500 mb-8">
          Governo do reino — Conselho Régio (Carta Institucional, Art. III;{' '}
          <span className="font-mono">docs/ADMINISTRACAO_REINO.md</span>).
        </p>

        {!hasAccess ? (
          <div className="bg-white/[0.03] border border-white/10 rounded-xl p-8 flex flex-col items-center text-center gap-3">
            <ShieldOff className="w-8 h-8 text-slate-500" />
            <p className="text-sm text-slate-400 max-w-md">
              Este painel é restrito a Conselheiros em exercício. Você não ocupa uma cadeira no
              momento — veja a página Eleições para acompanhar a próxima vaga.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6">
              <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Meu status</p>
              <p className="text-sm font-bold text-white">
                {isConselheiro ? `Conselheiro — ${countryLabel ?? 'país não definido'}` : 'Acesso via admin (modo suporte)'}
                {isRex && <span className="ml-2 text-amber-400">· Rex em exercício</span>}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <a href="/eleicoes" className="bg-white/[0.03] border border-white/10 hover:border-violet-500/30 rounded-xl p-5 flex items-center gap-3 transition-colors">
                <Vote className="w-5 h-5 text-violet-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-white">Eleições</p>
                  <p className="text-xs text-slate-500">Candidaturas e votação em andamento.</p>
                </div>
              </a>
              <a href="/polis-ranking" className="bg-white/[0.03] border border-white/10 hover:border-amber-500/30 rounded-xl p-5 flex items-center gap-3 transition-colors">
                <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-white">Ranking de Prosperidade (IPP)</p>
                  <p className="text-xs text-slate-500">Placar parcial das Polis do reino.</p>
                </div>
              </a>
            </div>

            <CouncilCompositionPanel />
            <PolisManagementPanel />
            <PolisBudgetApprovalQueue approverUid={uid} />
            <PolisCouncilRequestApprovalQueue decidedByUid={uid} />
            <PolisMediationContestQueue decidedByUid={uid} />
            <DisputeVotingQueue />

            {isRex && (
              <a
                href="/dominatium"
                className="bg-violet-500/[0.06] border border-violet-500/20 hover:border-violet-500/40 rounded-xl p-5 flex items-center gap-3 transition-colors"
              >
                <Landmark className="w-5 h-5 text-violet-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-white">Central do Rex — Dominatium</p>
                  <p className="text-xs text-slate-500">Aprovação de emissão nacional e contestações econômicas.</p>
                </div>
              </a>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
