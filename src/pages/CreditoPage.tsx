import { useState } from 'react';
import { ShieldCheck, TrendingUp, Landmark } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import { useUserData } from '../hooks/useUserData';
import EmergencyModePanel from '../components/credito/EmergencyModePanel';
import InvestorModePanel from '../components/credito/InvestorModePanel';

type CreditoMode = 'emergency' | 'investor';

export default function CreditoPage() {
  const { userData, loading } = useUserData();
  const [mode, setMode] = useState<CreditoMode>('emergency');

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-emerald-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20" />

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="w-full max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <Landmark className="w-7 h-7 text-emerald-400" />
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
              Simulador de Crédito Nacional
            </h1>
          </div>
          <p className="text-sm text-slate-500 mb-8">
            O Pote Nacional do seu país como credor exclusivo - proteção contra suspensão e financiamento de
            projetos, sempre com juros retornando integralmente ao Pote.
          </p>

          <div className="flex bg-black/20 p-1 rounded-lg border border-white/10 w-fit mb-8">
            <button
              type="button"
              onClick={() => setMode('emergency')}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs font-bold uppercase transition ${
                mode === 'emergency' ? 'bg-white/10 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" /> Modo de Emergência
            </button>
            <button
              type="button"
              onClick={() => setMode('investor')}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs font-bold uppercase transition ${
                mode === 'investor' ? 'bg-white/10 text-violet-400 border border-violet-500/30' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" /> Modo Investidor
            </button>
          </div>

          {loading ? (
            <p className="text-sm text-slate-500 font-mono text-center py-10">Carregando...</p>
          ) : mode === 'emergency' ? (
            <EmergencyModePanel
              uid={userData?.uid}
              name={userData?.name}
              countryCode={userData?.countryCode}
              dracmas={userData?.dracmas}
            />
          ) : (
            <InvestorModePanel
              uid={userData?.uid}
              name={userData?.name}
              countryCode={userData?.countryCode}
              xp={userData?.xp}
              isConselheiro={userData?.conselheiro === true}
            />
          )}
        </div>
      </main>
    </div>
  );
}
