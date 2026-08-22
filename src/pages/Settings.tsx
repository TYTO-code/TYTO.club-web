import type { User } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { Bot, Settings as SettingsIcon } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import { ToolPanel } from '../components/dev-tools/DevToolsUI.tsx';
import { db } from '../services/firebase';

interface SettingsProps {
  user: User;
  userData: any;
}

function ToggleSwitch({ checked, onChange, disabled }: { checked: boolean; onChange: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        checked ? 'bg-gradient-to-r from-violet-500 to-fuchsia-600 border-transparent' : 'bg-white/10 border-white/10'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

export default function Settings({ user, userData }: SettingsProps) {
  const isMerchant = userData?.accountType === 'merchant';
  const assistantEnabled = userData?.assistantEnabled === true;

  const handleToggleAssistant = async () => {
    if (isMerchant) return;
    await updateDoc(doc(db, 'users', user.uid), { assistantEnabled: !assistantEnabled });
  };

  return (
    <div className="min-h-screen bg-[#05000d] text-slate-200 font-sans selection:bg-violet-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20" />

      <Navbars />

      <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-violet-900/20 via-[#05000d] to-[#05000d] pt-24 pb-16 px-6">
        <div className="mx-auto max-w-3xl space-y-8">
          <header>
            <div className="flex items-center gap-2 text-violet-400 text-[11px] font-bold uppercase tracking-widest mb-2">
              <SettingsIcon className="h-4 w-4" /> TYTO
            </div>
            <h1 className="text-4xl md:text-5xl font-black tracking-tighter uppercase text-white">
              Configurações
            </h1>
            <p className="text-slate-400 text-sm mt-1 max-w-xl">
              Preferências e integrações da sua conta.
            </p>
          </header>

          <ToolPanel
            icon={Bot}
            title="Assistente Virtual"
            description="Permita que um assistente virtual pessoal se conecte à TYTO."
          >
            <div className="flex items-start justify-between gap-4">
              <div className="max-w-md">
                <p className="text-sm text-slate-200 font-bold mb-1">Ativar assistente virtual</p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  A conexão é totalmente opcional. Quando ativada, um novo espaço fica disponível em{' '}
                  <a href="/assistente" className="text-violet-300 hover:underline">
                    Assistente Virtual
                  </a>{' '}
                  para você configurar nome, imagem, permissões e a chave de integração do seu assistente.
                  {isMerchant && ' Indisponível para contas de mercador.'}
                </p>
              </div>
              <ToggleSwitch checked={assistantEnabled} onChange={handleToggleAssistant} disabled={isMerchant} />
            </div>
          </ToolPanel>
        </div>
      </main>
    </div>
  );
}
