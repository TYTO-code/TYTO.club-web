import { useMemo, useState } from 'react';
import { Link2, Loader2, Plus, ShoppingCart } from 'lucide-react';
import { useProjectDirectory } from '../hooks/useProjectDirectory';
import { useMySellerRequests } from '../hooks/useProjectSellerRequests';
import { useMyProjectSales } from '../hooks/useProjectSales';
import { requestSellerLink } from '../services/projectSellerService';
import { registerSale } from '../services/projectSaleService';
import type { ProjectSellerRequestStatus } from '../types/projectSellerRequest';
import type { ProjectSaleStatus } from '../types/projectSale';
import { useAlertModal } from './AlertModalProvider';

interface ProjectSellerLinkPanelProps {
  sellerUid: string;
  sellerName: string;
}

const REQUEST_STATUS_LABELS: Record<ProjectSellerRequestStatus, string> = {
  pending_approval: 'Pendente',
  approved: 'Aprovado',
  rejected: 'Recusado',
};

const REQUEST_STATUS_CLASSES: Record<ProjectSellerRequestStatus, string> = {
  pending_approval: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  approved: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  rejected: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
};

const SALE_STATUS_LABELS: Record<ProjectSaleStatus, string> = {
  pending_approval: 'Aguardando aprovação',
  approved: 'Aprovada',
  rejected: 'Recusada',
};

const SALE_STATUS_CLASSES: Record<ProjectSaleStatus, string> = {
  pending_approval: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  approved: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  rejected: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
};

export default function ProjectSellerLinkPanel({ sellerUid, sellerName }: ProjectSellerLinkPanelProps) {
  const { showAlert } = useAlertModal();
  const { projects, loading: projectsLoading } = useProjectDirectory();
  const { requests, loading: requestsLoading } = useMySellerRequests(sellerUid);
  const { sales, loading: salesLoading } = useMyProjectSales(sellerUid);

  const [isRequesting, setIsRequesting] = useState(false);
  const [requestProjectId, setRequestProjectId] = useState('');
  const [requestMessage, setRequestMessage] = useState('');

  const [isRegisteringSale, setIsRegisteringSale] = useState(false);
  const [saleForm, setSaleForm] = useState({
    projectId: '',
    clientName: '',
    description: '',
    amount: 0,
    rewardDracmas: 0,
  });

  const pendingRequestProjectIds = useMemo(
    () => new Set(requests.filter((r) => r.status === 'pending_approval').map((r) => r.projectId)),
    [requests]
  );

  const sellerProjects = useMemo(
    () => projects.filter((project) => project.members[sellerUid] === 'seller'),
    [projects, sellerUid]
  );

  const linkableProjects = useMemo(
    () => projects.filter((project) => !project.members[sellerUid] && !pendingRequestProjectIds.has(project.id)),
    [projects, sellerUid, pendingRequestProjectIds]
  );

  const handleRequestLink = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const project = linkableProjects.find((p) => p.id === requestProjectId);
    if (!project) {
      showAlert('Selecione um projeto para solicitar o vínculo.', { type: 'warning' });
      return;
    }

    setIsRequesting(true);
    try {
      await requestSellerLink({
        projectId: project.id,
        projectTitle: project.title,
        sellerUid,
        sellerName,
        message: requestMessage,
      });
      setRequestProjectId('');
      setRequestMessage('');
      showAlert('Solicitação enviada ao líder do projeto.', { type: 'success' });
    } catch (error) {
      console.error('Erro ao solicitar vínculo de vendedor:', error);
      const message = error instanceof Error ? error.message : 'Não foi possível enviar a solicitação.';
      showAlert(message, { type: 'error' });
    } finally {
      setIsRequesting(false);
    }
  };

  const handleRegisterSale = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const project = sellerProjects.find((p) => p.id === saleForm.projectId);
    if (!project) {
      showAlert('Selecione um projeto do qual você é vendedor.', { type: 'warning' });
      return;
    }

    setIsRegisteringSale(true);
    try {
      await registerSale({
        projectId: project.id,
        projectTitle: project.title,
        sellerUid,
        sellerName,
        clientName: saleForm.clientName,
        description: saleForm.description,
        amount: saleForm.amount,
        rewardDracmas: saleForm.rewardDracmas,
      });
      setSaleForm({ projectId: saleForm.projectId, clientName: '', description: '', amount: 0, rewardDracmas: 0 });
      showAlert('Venda registrada - aguardando aprovação do líder do projeto.', { type: 'success' });
    } catch (error) {
      console.error('Erro ao registrar venda de projeto:', error);
      const message = error instanceof Error ? error.message : 'Não foi possível registrar a venda.';
      showAlert(message, { type: 'error' });
    } finally {
      setIsRegisteringSale(false);
    }
  };

  return (
    <section className="bg-slate-900/40 p-6 rounded-xl border border-white/5 space-y-8">
      <div className="flex items-center gap-2">
        <Link2 className="text-[#8C04EC] w-5 h-5" />
        <h3 className="text-sm font-bold text-violet-300 uppercase tracking-widest">Vínculo com Projetos</h3>
      </div>

      <div className="space-y-3">
        <p className="text-xs text-slate-400">
          Solicite vínculo a um projeto como vendedor. Se aprovado pelo líder, você poderá registrar vendas e ganhar
          Dracmas por cada uma aprovada.
        </p>

        <form onSubmit={handleRequestLink} className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-black/20 border border-white/5 rounded-lg p-4">
          <select
            value={requestProjectId}
            onChange={(e) => setRequestProjectId(e.target.value)}
            disabled={isRequesting || projectsLoading || linkableProjects.length === 0}
            className="bg-black/50 border border-white/10 rounded-lg text-sm text-slate-200 h-11 px-3 outline-none focus:border-[#8C04EC]/60 disabled:opacity-50"
          >
            <option value="">
              {linkableProjects.length === 0 ? 'Nenhum projeto disponível' : 'Selecione um projeto'}
            </option>
            {linkableProjects.map((project) => (
              <option key={project.id} value={project.id}>{project.title}</option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Mensagem (opcional)"
            value={requestMessage}
            onChange={(e) => setRequestMessage(e.target.value)}
            className="bg-black/50 border border-white/10 rounded-lg text-sm text-white h-11 px-3 outline-none focus:border-[#8C04EC]/60"
          />

          <button
            type="submit"
            disabled={isRequesting || !requestProjectId}
            className="sm:col-span-2 bg-[#8C04EC] hover:bg-[#9F1FF2] disabled:opacity-50 h-11 rounded-lg font-bold uppercase tracking-widest text-white transition-colors flex items-center justify-center gap-2"
          >
            {isRequesting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Solicitar Vínculo
          </button>
        </form>

        {requestsLoading ? (
          <div className="py-4 text-center text-slate-500 text-xs font-mono uppercase tracking-widest">Carregando...</div>
        ) : requests.length > 0 ? (
          <div className="space-y-2">
            {requests.map((request) => (
              <div key={request.id} className="flex items-center justify-between gap-4 bg-black/20 border border-white/5 rounded-lg p-3">
                <p className="text-sm font-bold text-white truncate">{request.projectTitle}</p>
                <span className={`shrink-0 rounded-full border px-2 py-1 text-[10px] font-mono uppercase ${REQUEST_STATUS_CLASSES[request.status]}`}>
                  {REQUEST_STATUS_LABELS[request.status]}
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {sellerProjects.length > 0 && (
        <div className="space-y-3 pt-6 border-t border-white/5">
          <div className="flex items-center gap-2">
            <ShoppingCart className="text-emerald-400 w-4 h-4" />
            <h4 className="text-xs font-bold text-emerald-400/90 uppercase tracking-widest">Registrar Venda</h4>
          </div>

          <form onSubmit={handleRegisterSale} className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-black/20 border border-white/5 rounded-lg p-4">
            <select
              value={saleForm.projectId}
              onChange={(e) => setSaleForm((current) => ({ ...current, projectId: e.target.value }))}
              disabled={isRegisteringSale}
              className="bg-black/50 border border-white/10 rounded-lg text-sm text-slate-200 h-11 px-3 outline-none focus:border-[#8C04EC]/60 sm:col-span-2"
            >
              <option value="">Selecione o projeto</option>
              {sellerProjects.map((project) => (
                <option key={project.id} value={project.id}>{project.title}</option>
              ))}
            </select>

            <input
              type="text"
              placeholder="Nome do cliente"
              value={saleForm.clientName}
              onChange={(e) => setSaleForm((current) => ({ ...current, clientName: e.target.value }))}
              required
              className="bg-black/50 border border-white/10 rounded-lg text-sm text-white h-11 px-3 outline-none focus:border-[#8C04EC]/60"
            />

            <input
              type="number"
              placeholder="Valor da venda (R$)"
              value={saleForm.amount || ''}
              min={0}
              step="0.01"
              onChange={(e) => setSaleForm((current) => ({ ...current, amount: Number(e.target.value) }))}
              required
              className="bg-black/50 border border-white/10 rounded-lg text-sm text-white h-11 px-3 outline-none focus:border-[#8C04EC]/60"
            />

            <textarea
              placeholder="Descrição (opcional)"
              value={saleForm.description}
              onChange={(e) => setSaleForm((current) => ({ ...current, description: e.target.value }))}
              className="bg-black/50 border border-white/10 rounded-lg text-sm text-white p-3 outline-none focus:border-[#8C04EC]/60 sm:col-span-2 min-h-[60px]"
            />

            <input
              type="number"
              placeholder="Dracmas solicitados"
              value={saleForm.rewardDracmas || ''}
              min={1}
              step="1"
              onChange={(e) => setSaleForm((current) => ({ ...current, rewardDracmas: Number(e.target.value) }))}
              required
              className="bg-black/50 border border-white/10 rounded-lg text-sm text-white h-11 px-3 outline-none focus:border-[#8C04EC]/60 sm:col-span-2"
            />

            <button
              type="submit"
              disabled={isRegisteringSale || !saleForm.projectId}
              className="sm:col-span-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 h-11 rounded-lg font-bold uppercase tracking-widest text-white transition-colors flex items-center justify-center gap-2"
            >
              {isRegisteringSale ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Registrar Venda
            </button>
          </form>

          {salesLoading ? (
            <div className="py-4 text-center text-slate-500 text-xs font-mono uppercase tracking-widest">Carregando...</div>
          ) : sales.length === 0 ? (
            <div className="py-6 text-center text-slate-500 text-xs font-mono uppercase tracking-widest border border-dashed border-white/10 rounded-lg">
              Nenhuma venda registrada ainda.
            </div>
          ) : (
            <div className="space-y-2">
              {sales.map((sale) => (
                <div key={sale.id} className="flex items-center justify-between gap-4 bg-black/20 border border-white/5 rounded-lg p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{sale.clientName}</p>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider truncate">{sale.projectTitle}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-mono text-emerald-400">+{sale.rewardDracmas} Ð</span>
                    <span className={`rounded-full border px-2 py-1 text-[10px] font-mono uppercase ${SALE_STATUS_CLASSES[sale.status]}`}>
                      {SALE_STATUS_LABELS[sale.status]}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
