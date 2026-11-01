import { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import { SalesHubSessionProvider } from '../hooks/useSalesHubSession';
import { SalesHubLayoutProvider } from '../hooks/useSalesHubLayout';
import SalesHubSidebar from '../components/sales-hub/SalesHubSidebar';
import type { SalesHubTab } from '../components/sales-hub/SalesHubSidebar';
import SalesHubDashboard from '../components/sales-hub/SalesHubDashboard';
import SalesHubCRM from '../components/sales-hub/SalesHubCRM';
import SalesHubPipeline from '../components/sales-hub/SalesHubPipeline';
import SalesHubCatalog from '../components/sales-hub/SalesHubCatalog';
import SalesHubProposals from '../components/sales-hub/SalesHubProposals';
import SalesHubCalculator from '../components/sales-hub/SalesHubCalculator';
import SalesHubMaterials from '../components/sales-hub/SalesHubMaterials';
import SalesHubGoals from '../components/sales-hub/SalesHubGoals';
import SalesHubCommissions from '../components/sales-hub/SalesHubCommissions';
import SalesHubRanking from '../components/sales-hub/SalesHubRanking';
import SalesHubProfile from '../components/sales-hub/SalesHubProfile';

interface SalesHubProps {
  userData: {
    uid?: string;
    displayName?: string;
    name?: string;
    email?: string;
    accountType?: string;
    admin?: boolean;
    [key: string]: unknown;
  } | null;
}

export default function SalesHub({ userData }: SalesHubProps) {
  const [activeTab, setActiveTab] = useState<SalesHubTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pendingProductId, setPendingProductId] = useState<string | null>(null);

  const isMerchant = userData?.accountType === 'merchant';
  const isRealAdmin = userData?.admin === true;

  if (!userData || (!isMerchant && !isRealAdmin)) {
    return (
      <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans flex flex-col">
        <Navbars />
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center max-w-md">
            <ShieldAlert className="w-10 h-10 text-violet-400 mx-auto mb-4" />
            <p className="text-white font-black uppercase tracking-[0.3em] text-sm">Acesso Restrito</p>
            <p className="mt-3 text-slate-400 text-sm">
              O TYTO Sales Hub é exclusivo para vendedores vinculados à comunidade TYTO. Fale com um administrador se você
              deveria ter uma conta comercial (Mercador).
            </p>
          </div>
        </div>
      </div>
    );
  }

  const uid = userData.uid ?? 'anon-seller';
  const name = userData.displayName || userData.name || userData.email || 'Vendedor TYTO';

  const handleUseInProposal = (productId: string) => {
    setPendingProductId(productId);
    setActiveTab('proposals');
  };

  return (
    <SalesHubSessionProvider uid={uid} name={name} isRealAdmin={isRealAdmin}>
      <SalesHubLayoutProvider onOpenMobileMenu={() => setMobileMenuOpen(true)}>
        <div className="h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-violet-500/30 flex flex-col overflow-hidden">
          <Navbars />
          <div className="fixed inset-0 pointer-events-none opacity-20 bg-[radial-gradient(ellipse_at_top,_rgba(124,58,237,0.25),_transparent_60%)]" />

          <div className="flex flex-1 overflow-hidden relative z-10">
            <SalesHubSidebar
              activeTab={activeTab}
              onTabChange={setActiveTab}
              mobileOpen={mobileMenuOpen}
              onCloseMobile={() => setMobileMenuOpen(false)}
            />

            <div className="flex-1 flex flex-col overflow-hidden">
              {activeTab === 'dashboard' && <SalesHubDashboard />}
              {activeTab === 'crm' && <SalesHubCRM />}
              {activeTab === 'pipeline' && <SalesHubPipeline />}
              {activeTab === 'catalog' && <SalesHubCatalog onUseInProposal={handleUseInProposal} />}
              {activeTab === 'proposals' && (
                <SalesHubProposals initialProductId={pendingProductId} onConsumeInitialProduct={() => setPendingProductId(null)} />
              )}
              {activeTab === 'calculator' && <SalesHubCalculator />}
              {activeTab === 'materials' && <SalesHubMaterials />}
              {activeTab === 'goals' && <SalesHubGoals />}
              {activeTab === 'commissions' && <SalesHubCommissions />}
              {activeTab === 'ranking' && <SalesHubRanking />}
              {activeTab === 'profile' && <SalesHubProfile />}
            </div>
          </div>
        </div>
      </SalesHubLayoutProvider>
    </SalesHubSessionProvider>
  );
}
