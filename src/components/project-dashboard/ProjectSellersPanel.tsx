import { useState } from 'react';
import { Check, Loader2, ShoppingCart, UserCheck, X } from 'lucide-react';
import { useProjectSellerRequestsByProject } from '../../hooks/useProjectSellerRequests';
import { useProjectSalesByProject } from '../../hooks/useProjectSales';
import { approveSellerRequest, rejectSellerRequest } from '../../services/projectSellerService';
import { approveSale, rejectSale } from '../../services/projectSaleService';
import { useAlertModal } from '../AlertModalProvider';

interface ProjectSellersPanelProps {
  projectId: string;
  approverUid: string;
  /** `users.dracmas` só pode ser alterado por admin (regra do Firestore) — aprovar uma venda credita Dracmas, então só admin pode decidir vendas. O líder ainda decide os vínculos (não mexem em dracmas). */
  isAdmin: boolean;
}

export default function ProjectSellersPanel({ projectId, approverUid, isAdmin }: ProjectSellersPanelProps) {
  const { showAlert } = useAlertModal();
  const { requests, loading: requestsLoading } = useProjectSellerRequestsByProject(projectId);
  const { sales, loading: salesLoading } = useProjectSalesByProject(projectId);

  const [decidingRequestId, setDecidingRequestId] = useState<string | null>(null);
  const [decidingSaleId, setDecidingSaleId] = useState<string | null>(null);

  const pendingRequests = requests.filter((r) => r.status === 'pending_approval');
  const pendingSales = sales.filter((s) => s.status === 'pending_approval');
  const approvedSellers = requests.filter((r) => r.status === 'approved');

  const handleApproveRequest = async (requestId: string) => {
    setDecidingRequestId(requestId);
    try {
      await approveSellerRequest(requestId, approverUid);
    } catch (error) {
      console.error('Erro ao aprovar solicitação de vendedor:', error);
      showAlert(error instanceof Error ? error.message : 'Não foi possível aprovar a solicitação.', { type: 'error' });
    } finally {
      setDecidingRequestId(null);
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    setDecidingRequestId(requestId);
    try {
      await rejectSellerRequest(requestId, approverUid);
    } catch (error) {
      console.error('Erro ao recusar solicitação de vendedor:', error);
      showAlert(error instanceof Error ? error.message : 'Não foi possível recusar a solicitação.', { type: 'error' });
    } finally {
      setDecidingRequestId(null);
    }
  };

  const handleApproveSale = async (saleId: string) => {
    setDecidingSaleId(saleId);
    try {
      await approveSale(saleId, approverUid);
    } catch (error) {
      console.error('Erro ao aprovar venda:', error);
      showAlert(error instanceof Error ? error.message : 'Não foi possível aprovar a venda.', { type: 'error' });
    } finally {
      setDecidingSaleId(null);
    }
  };

  const handleRejectSale = async (saleId: string) => {
    setDecidingSaleId(saleId);
    try {
      await rejectSale(saleId, approverUid);
    } catch (error) {
      console.error('Erro ao recusar venda:', error);
      showAlert(error instanceof Error ? error.message : 'Não foi possível recusar a venda.', { type: 'error' });
    } finally {
      setDecidingSaleId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-black text-white uppercase tracking-wider">Vendedores</h2>
        <p className="text-xs font-mono text-slate-400">
          Aprove vínculos de vendedores e vendas registradas para este projeto — cada venda aprovada credita Dracmas ao vendedor.
        </p>
      </div>

      <div className="p-5 rounded-xl bg-white/[0.03] border border-white/10 space-y-4">
        <h3 className="text-xs font-mono uppercase tracking-widest text-slate-200 flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-cyan-400" /> Solicitações de Vínculo ({pendingRequests.length})
        </h3>

        {requestsLoading ? (
          <p className="text-xs font-mono text-slate-600 italic">Carregando...</p>
        ) : pendingRequests.length === 0 ? (
          <p className="text-xs font-mono text-slate-600 italic">Nenhuma solicitação pendente.</p>
        ) : (
          <div className="space-y-2">
            {pendingRequests.map((request) => (
              <div key={request.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg bg-slate-950 border border-white/10">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">{request.sellerName}</p>
                  {request.message && <p className="text-xs text-slate-400 mt-0.5">{request.message}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleApproveRequest(request.id)}
                    disabled={decidingRequestId === request.id}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white transition-colors"
                  >
                    {decidingRequestId === request.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    Aprovar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRejectRequest(request.id)}
                    disabled={decidingRequestId === request.id}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-500 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    Recusar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="p-5 rounded-xl bg-white/[0.03] border border-white/10 space-y-4">
        <h3 className="text-xs font-mono uppercase tracking-widest text-slate-200 flex items-center gap-2">
          <ShoppingCart className="w-4 h-4 text-emerald-400" /> Vendas Aguardando Aprovação ({pendingSales.length})
        </h3>

        {!isAdmin && (
          <p className="text-[11px] font-mono text-amber-400/90">
            Só um admin pode aprovar vendas (o crédito de Dracmas exige permissão de admin). Encaminhe ao Conselho.
          </p>
        )}

        {salesLoading ? (
          <p className="text-xs font-mono text-slate-600 italic">Carregando...</p>
        ) : pendingSales.length === 0 ? (
          <p className="text-xs font-mono text-slate-600 italic">Nenhuma venda pendente.</p>
        ) : (
          <div className="space-y-2">
            {pendingSales.map((sale) => (
              <div key={sale.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg bg-slate-950 border border-white/10">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">{sale.clientName}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {sale.sellerName} · {sale.amount.toLocaleString('pt-BR', { style: 'currency', currency: sale.currency || 'BRL' })} ·{' '}
                    <span className="text-emerald-400">+{sale.rewardDracmas} Ð solicitados</span>
                  </p>
                  {sale.description && <p className="text-xs text-slate-500 mt-0.5">{sale.description}</p>}
                </div>
                {isAdmin && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleApproveSale(sale.id)}
                      disabled={decidingSaleId === sale.id}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white transition-colors"
                    >
                      {decidingSaleId === sale.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                      Aprovar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRejectSale(sale.id)}
                      disabled={decidingSaleId === sale.id}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-500 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                      Recusar
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="p-5 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
        <h3 className="text-xs font-mono uppercase tracking-widest text-slate-200">Vendedores Vinculados</h3>
        {approvedSellers.length === 0 ? (
          <p className="text-xs font-mono text-slate-600 italic">Nenhum vendedor vinculado ainda.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {approvedSellers.map((request) => (
              <span key={request.id} className="rounded-full bg-cyan-500/10 border border-cyan-500/20 px-3 py-1 text-xs text-cyan-300">
                {request.sellerName}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
