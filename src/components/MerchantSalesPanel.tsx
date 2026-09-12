import { useMemo, useState } from 'react';
import { Briefcase, Loader2, Plus } from 'lucide-react';
import { useMerchantSales } from '../hooks/useMerchantSales';
import { createSale, updateSaleStatus } from '../services/merchantSalesService';
import type { MerchantSaleKind, MerchantSaleStatus } from '../types/merchantSale';
import { useAlertModal } from './AlertModalProvider';

interface MerchantSalesPanelProps {
  merchantUid: string;
  merchantName: string;
}

const KIND_LABELS: Record<MerchantSaleKind, string> = {
  saas_subscription: 'SaaS',
  softhouse_service: 'Softhouse',
};

const STATUS_LABELS: Record<MerchantSaleStatus, string> = {
  prospect: 'Prospecção',
  negotiating: 'Negociação',
  closed_won: 'Fechado (Ganho)',
  closed_lost: 'Fechado (Perdido)',
  in_progress: 'Em Andamento',
  delivered: 'Entregue',
};

const STATUS_OPTIONS = Object.keys(STATUS_LABELS) as MerchantSaleStatus[];

export default function MerchantSalesPanel({ merchantUid, merchantName }: MerchantSalesPanelProps) {
  const { sales, loading } = useMerchantSales(merchantUid);
  const { showAlert } = useAlertModal();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({
    kind: 'saas_subscription' as MerchantSaleKind,
    clientName: '',
    description: '',
    amount: 0,
    status: 'prospect' as MerchantSaleStatus,
  });

  const metrics = useMemo(() => {
    const closedWon = sales.filter((sale) => sale.status === 'closed_won' || sale.status === 'delivered');
    const totalRevenue = closedWon.reduce((sum, sale) => sum + (sale.amount || 0), 0);

    return {
      totalRevenue,
      dealsCount: closedWon.length,
      openCount: sales.filter((sale) => sale.status === 'prospect' || sale.status === 'negotiating').length,
    };
  }, [sales]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const clientName = form.clientName.trim();
    if (!clientName) {
      showAlert('Informe o nome do cliente.', { type: 'warning' });
      return;
    }

    if (!Number.isFinite(form.amount) || form.amount < 0) {
      showAlert('Informe um valor válido.', { type: 'warning' });
      return;
    }

    setIsSubmitting(true);

    try {
      await createSale({
        merchantUid,
        merchantName,
        kind: form.kind,
        clientName,
        description: form.description.trim() || undefined,
        amount: form.amount,
        status: form.status,
      });

      setForm({ kind: 'saas_subscription', clientName: '', description: '', amount: 0, status: 'prospect' });
    } catch (error) {
      console.error('Erro ao registrar venda:', error);
      showAlert('Não foi possível registrar a venda. Tente novamente.', { type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="bg-slate-900/40 p-6 rounded-xl border border-white/5">
      <div className="flex items-center gap-2 mb-6">
        <Briefcase className="text-[#8C04EC] w-5 h-5" />
        <h3 className="text-sm font-bold text-violet-300 uppercase tracking-widest">Pipeline de Vendas</h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-black/30 border border-white/5 rounded-lg p-4">
          <p className="text-[10px] text-slate-500 uppercase tracking-widest">Receita Fechada</p>
          <p className="text-2xl font-black text-emerald-400 mt-1">
            {metrics.totalRevenue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
          </p>
        </div>
        <div className="bg-black/30 border border-white/5 rounded-lg p-4">
          <p className="text-[10px] text-slate-500 uppercase tracking-widest">Negócios Fechados</p>
          <p className="text-2xl font-black text-white mt-1">{metrics.dealsCount}</p>
        </div>
        <div className="bg-black/30 border border-white/5 rounded-lg p-4">
          <p className="text-[10px] text-slate-500 uppercase tracking-widest">Em Aberto</p>
          <p className="text-2xl font-black text-amber-400 mt-1">{metrics.openCount}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 bg-black/20 border border-white/5 rounded-lg p-4">
        <select
          value={form.kind}
          onChange={(e) => setForm((current) => ({ ...current, kind: e.target.value as MerchantSaleKind }))}
          className="bg-black/50 border border-white/10 rounded-lg text-sm text-slate-200 h-11 px-3 outline-none focus:border-[#8C04EC]/60"
        >
          <option value="saas_subscription">{KIND_LABELS.saas_subscription}</option>
          <option value="softhouse_service">{KIND_LABELS.softhouse_service}</option>
        </select>

        <input
          type="text"
          placeholder="Nome do cliente"
          value={form.clientName}
          onChange={(e) => setForm((current) => ({ ...current, clientName: e.target.value }))}
          required
          className="bg-black/50 border border-white/10 rounded-lg text-sm text-white h-11 px-3 outline-none focus:border-[#8C04EC]/60"
        />

        <input
          type="number"
          placeholder="Valor (R$)"
          value={form.amount || ''}
          min={0}
          step="0.01"
          onChange={(e) => setForm((current) => ({ ...current, amount: Number(e.target.value) }))}
          required
          className="bg-black/50 border border-white/10 rounded-lg text-sm text-white h-11 px-3 outline-none focus:border-[#8C04EC]/60"
        />

        <select
          value={form.status}
          onChange={(e) => setForm((current) => ({ ...current, status: e.target.value as MerchantSaleStatus }))}
          className="bg-black/50 border border-white/10 rounded-lg text-sm text-slate-200 h-11 px-3 outline-none focus:border-[#8C04EC]/60"
        >
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>{STATUS_LABELS[status]}</option>
          ))}
        </select>

        <textarea
          placeholder="Descrição (opcional)"
          value={form.description}
          onChange={(e) => setForm((current) => ({ ...current, description: e.target.value }))}
          className="bg-black/50 border border-white/10 rounded-lg text-sm text-white p-3 outline-none focus:border-[#8C04EC]/60 sm:col-span-2 min-h-[70px]"
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="sm:col-span-2 bg-[#8C04EC] hover:bg-[#9F1FF2] disabled:opacity-50 h-11 rounded-lg font-bold uppercase tracking-widest text-white transition-colors flex items-center justify-center gap-2"
        >
          {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Registrar Venda
        </button>
      </form>

      {loading ? (
        <div className="py-8 text-center text-slate-500 text-xs font-mono uppercase tracking-widest">Carregando...</div>
      ) : sales.length === 0 ? (
        <div className="py-8 text-center text-slate-500 text-xs font-mono uppercase tracking-widest border border-dashed border-white/10 rounded-lg">
          Nenhuma venda registrada ainda.
        </div>
      ) : (
        <div className="space-y-2">
          {sales.map((sale) => (
            <div key={sale.id} className="flex items-center justify-between gap-4 bg-black/20 border border-white/5 rounded-lg p-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate">{sale.clientName}</p>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider">{KIND_LABELS[sale.kind]}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-sm font-mono text-emerald-400">
                  {sale.amount.toLocaleString('pt-BR', { style: 'currency', currency: sale.currency || 'BRL' })}
                </span>
                <select
                  value={sale.status}
                  onChange={(e) => void updateSaleStatus(sale.id, e.target.value as MerchantSaleStatus)}
                  className="bg-black/50 border border-white/10 rounded-md text-xs text-slate-300 h-8 px-2 outline-none focus:border-[#8C04EC]/60"
                >
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>{STATUS_LABELS[status]}</option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
