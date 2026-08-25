import { useEffect, useMemo, useState } from 'react';
import { Plus, X, Trash2, Copy, Printer, Eye, CopyPlus, Link2 } from 'lucide-react';
import {
  useSalesHub,
  addProposal,
  setProposalStatus,
  duplicateProposal,
  deleteProposal,
  moveLeadStage,
  convertLeadToClient,
} from '../../hooks/useSalesHub';
import { useSalesHubSession } from '../../hooks/useSalesHubSession';
import { PROPOSAL_STATUS_LABELS } from '../../types/salesHub';
import type { ProposalItem, ProposalStatus, SalesProposal } from '../../types/salesHub';
import { computeProposalTotals, formatCurrencyBRL } from '../../utils/salesHubCalc';
import { openProposalPrintWindow } from '../../utils/salesHubPrint';
import SalesHubTopbar from './SalesHubTopbar';
import { Badge, EmptyState, buttonGhostClass, buttonPrimaryClass, buttonDangerClass, inputClass, labelClass } from './SalesHubUI';

const STATUS_TONES: Record<ProposalStatus, 'violet' | 'emerald' | 'rose' | 'amber' | 'slate' | 'cyan'> = {
  rascunho: 'slate',
  enviada: 'cyan',
  visualizada: 'violet',
  negociacao: 'amber',
  aceita: 'emerald',
  recusada: 'rose',
  expirada: 'slate',
};

interface SalesHubProposalsProps {
  initialProductId?: string | null;
  onConsumeInitialProduct: () => void;
}

export default function SalesHubProposals({ initialProductId, onConsumeInitialProduct }: SalesHubProposalsProps) {
  const data = useSalesHub();
  const session = useSalesHubSession();

  const [statusFilter, setStatusFilter] = useState<'todas' | ProposalStatus>('todas');
  const [showBuilder, setShowBuilder] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const [leadId, setLeadId] = useState('');
  const [items, setItems] = useState<Omit<ProposalItem, 'id'>[]>([]);
  const [pickProductId, setPickProductId] = useState('');
  const [extraDiscountPercent, setExtraDiscountPercent] = useState(0);
  const [term, setTerm] = useState('12 meses');
  const [paymentConditions, setPaymentConditions] = useState('');
  const [notes, setNotes] = useState('');
  const [validUntil, setValidUntil] = useState(() => new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10));

  const visibleLeads = useMemo(
    () => (session.canSeeAllSellers ? data.leads : data.leads.filter((lead) => lead.ownerUid === session.uid)),
    [data.leads, session]
  );

  const visibleProposals = useMemo(() => {
    let proposals = session.canSeeAllSellers ? data.proposals : data.proposals.filter((p) => p.sellerUid === session.uid);
    if (statusFilter !== 'todas') proposals = proposals.filter((p) => p.status === statusFilter);
    return [...proposals].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [data.proposals, session, statusFilter]);

  const resetBuilder = () => {
    setLeadId('');
    setItems([]);
    setPickProductId('');
    setExtraDiscountPercent(0);
    setTerm('12 meses');
    setPaymentConditions('');
    setNotes('');
    setValidUntil(new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10));
  };

  useEffect(() => {
    if (!initialProductId) return;
    const product = data.products.find((p) => p.id === initialProductId);
    if (!product) return;
    resetBuilder();
    setItems([{
      productId: product.id,
      productName: product.name,
      billingModel: product.billingModel,
      quantity: 1,
      unitPrice: product.basePrice,
      discountPercent: 0,
      commissionPercent: product.commissionPercent,
    }]);
    setShowBuilder(true);
    onConsumeInitialProduct();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialProductId]);

  const selectedLead = data.leads.find((lead) => lead.id === leadId) ?? null;
  const builderTotals = useMemo(() => computeProposalTotals(items, extraDiscountPercent), [items, extraDiscountPercent]);

  const handleAddItem = () => {
    const product = data.products.find((p) => p.id === pickProductId);
    if (!product) return;
    setItems((current) => [
      ...current,
      {
        productId: product.id,
        productName: product.name,
        billingModel: product.billingModel,
        quantity: 1,
        unitPrice: product.basePrice,
        discountPercent: 0,
        commissionPercent: product.commissionPercent,
      },
    ]);
    setPickProductId('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || items.length === 0) return;
    addProposal({
      leadId: selectedLead.id,
      clientName: selectedLead.contactName,
      companyName: selectedLead.companyName,
      sellerUid: selectedLead.ownerUid,
      sellerName: selectedLead.ownerName,
      items,
      extraDiscountPercent,
      term,
      paymentConditions,
      notes,
      validUntil,
    });
    setShowBuilder(false);
    resetBuilder();
  };

  const handleStatusChange = (proposal: SalesProposal, status: ProposalStatus) => {
    setProposalStatus(proposal.id, status);
    if (status === 'enviada') moveLeadStage(proposal.leadId, 'proposta_enviada');
    if (status === 'negociacao') moveLeadStage(proposal.leadId, 'negociacao');
    if (status === 'aceita') convertLeadToClient(proposal.leadId);
    if (status === 'recusada') moveLeadStage(proposal.leadId, 'fechado_perdido');
  };

  const handleShare = async (proposal: SalesProposal) => {
    const link = `${window.location.origin}/sales-hub/propostas/${proposal.shareToken}`;
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      window.prompt('Copie o link da proposta:', link);
    }
  };

  const previewProposal = data.proposals.find((p) => p.id === previewId) ?? null;

  return (
    <div className="flex flex-col h-full">
      <SalesHubTopbar title="Propostas" />

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className={`${inputClass} w-auto`}>
            <option value="todas">Todos os status</option>
            {(Object.keys(PROPOSAL_STATUS_LABELS) as ProposalStatus[]).map((status) => (
              <option key={status} value={status}>{PROPOSAL_STATUS_LABELS[status]}</option>
            ))}
          </select>
          <div className="flex-1" />
          <button onClick={() => { resetBuilder(); setShowBuilder(true); }} className={buttonPrimaryClass}>
            <Plus className="w-3.5 h-3.5" /> Nova Proposta
          </button>
        </div>

        {visibleProposals.length === 0 ? (
          <EmptyState message="Nenhuma proposta encontrada." />
        ) : (
          <div className="space-y-3">
            {visibleProposals.map((proposal) => {
              const totals = computeProposalTotals(proposal.items, proposal.extraDiscountPercent);
              return (
                <div key={proposal.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-white truncate">{proposal.companyName}</p>
                      <Badge label={proposal.code} tone="slate" />
                    </div>
                    <p className="text-xs text-slate-400">{proposal.clientName} · {proposal.sellerName}</p>
                    <p className="text-[10px] text-slate-500 mt-1">Válida até {proposal.validUntil} · {proposal.items.length} item(ns)</p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-lg font-black text-emerald-400">{formatCurrencyBRL(totals.finalTotal)}</p>
                    <p className="text-[10px] text-slate-500">Comissão: {formatCurrencyBRL(totals.commissionTotal)}</p>
                  </div>

                  <select
                    value={proposal.status}
                    onChange={(e) => handleStatusChange(proposal, e.target.value as ProposalStatus)}
                    className={`${inputClass} w-auto shrink-0`}
                  >
                    {(Object.keys(PROPOSAL_STATUS_LABELS) as ProposalStatus[]).map((status) => (
                      <option key={status} value={status}>{PROPOSAL_STATUS_LABELS[status]}</option>
                    ))}
                  </select>
                  <Badge label={PROPOSAL_STATUS_LABELS[proposal.status]} tone={STATUS_TONES[proposal.status]} />

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button title="Visualizar" onClick={() => setPreviewId(proposal.id)} className={buttonGhostClass}><Eye className="w-3.5 h-3.5" /></button>
                    <button title="Exportar PDF" onClick={() => openProposalPrintWindow(proposal)} className={buttonGhostClass}><Printer className="w-3.5 h-3.5" /></button>
                    <button title="Duplicar" onClick={() => duplicateProposal(proposal.id)} className={buttonGhostClass}><CopyPlus className="w-3.5 h-3.5" /></button>
                    <button title="Compartilhar link" onClick={() => handleShare(proposal)} className={buttonGhostClass}><Link2 className="w-3.5 h-3.5" /></button>
                    <button title="Excluir" onClick={() => window.confirm('Excluir esta proposta?') && deleteProposal(proposal.id)} className={buttonDangerClass}><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showBuilder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <form onSubmit={handleSubmit} className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border border-violet-500/20 bg-[#0a0210] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black uppercase tracking-wider text-white">Nova Proposta</h3>
              <button type="button" onClick={() => setShowBuilder(false)} className="text-slate-500 hover:text-white"><X className="w-5 h-5" /></button>
            </div>

            <div>
              <label className={labelClass}>1. Cliente (lead do CRM) *</label>
              <select required className={inputClass} value={leadId} onChange={(e) => setLeadId(e.target.value)}>
                <option value="">Selecione um lead...</option>
                {visibleLeads.map((lead) => (
                  <option key={lead.id} value={lead.id}>{lead.companyName}: {lead.contactName}</option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>2. Produtos/Serviços</label>
              <div className="flex gap-2">
                <select value={pickProductId} onChange={(e) => setPickProductId(e.target.value)} className={inputClass}>
                  <option value="">Adicionar produto...</option>
                  {data.products.filter((p) => p.active).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <button type="button" onClick={handleAddItem} disabled={!pickProductId} className={buttonGhostClass}><Plus className="w-3.5 h-3.5" /></button>
              </div>

              {items.length > 0 && (
                <div className="mt-3 space-y-2">
                  {items.map((item, index) => (
                    <div key={`${item.productId}-${index}`} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center rounded-lg border border-white/10 bg-black/20 p-3">
                      <span className="text-xs text-slate-200 sm:col-span-1 truncate">{item.productName}</span>
                      <input
                        type="number" min={1} value={item.quantity}
                        onChange={(e) => setItems((cur) => cur.map((it, i) => i === index ? { ...it, quantity: Number(e.target.value) } : it))}
                        className={`${inputClass} h-9`}
                        title="Quantidade"
                      />
                      <input
                        type="number" min={0} value={item.unitPrice}
                        onChange={(e) => setItems((cur) => cur.map((it, i) => i === index ? { ...it, unitPrice: Number(e.target.value) } : it))}
                        className={`${inputClass} h-9`}
                        title="Valor unitário"
                      />
                      <input
                        type="number" min={0} max={100} value={item.discountPercent}
                        onChange={(e) => setItems((cur) => cur.map((it, i) => i === index ? { ...it, discountPercent: Number(e.target.value) } : it))}
                        className={`${inputClass} h-9`}
                        title="Desconto %"
                      />
                      <button type="button" onClick={() => setItems((cur) => cur.filter((_, i) => i !== index))} className="text-rose-400 hover:text-rose-300 text-xs justify-self-end">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <p className="text-[10px] text-slate-500 font-mono">Colunas: qtd · valor unit. (R$) · desconto (%)</p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelClass}>Desconto adicional (%)</label>
                <input type="number" min={0} max={100} className={inputClass} value={extraDiscountPercent} onChange={(e) => setExtraDiscountPercent(Number(e.target.value))} />
              </div>
              <div>
                <label className={labelClass}>Prazo</label>
                <input className={inputClass} value={term} onChange={(e) => setTerm(e.target.value)} />
              </div>
              <div>
                <label className={labelClass}>Validade da proposta</label>
                <input type="date" className={inputClass} value={validUntil} onChange={(e) => setValidUntil(e.target.value)} />
              </div>
              <div className="sm:col-span-3">
                <label className={labelClass}>Condições de pagamento</label>
                <input className={inputClass} value={paymentConditions} onChange={(e) => setPaymentConditions(e.target.value)} placeholder="Ex.: 50% na assinatura, 50% na entrega" />
              </div>
              <div className="sm:col-span-3">
                <label className={labelClass}>Observações</label>
                <textarea className={`${inputClass} min-h-[70px]`} value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
            </div>

            {items.length > 0 && (
              <div className="rounded-xl border border-violet-500/20 bg-violet-950/20 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div><p className="text-slate-500 uppercase text-[10px]">Bruto</p><p className="font-bold text-slate-200">{formatCurrencyBRL(builderTotals.grossTotal)}</p></div>
                <div><p className="text-slate-500 uppercase text-[10px]">Descontos</p><p className="font-bold text-rose-400">-{formatCurrencyBRL(builderTotals.itemDiscountTotal + builderTotals.extraDiscountAmount)}</p></div>
                <div><p className="text-slate-500 uppercase text-[10px]">Valor Final</p><p className="font-black text-emerald-400">{formatCurrencyBRL(builderTotals.finalTotal)}</p></div>
                <div><p className="text-slate-500 uppercase text-[10px]">Comissão</p><p className="font-bold text-violet-300">{formatCurrencyBRL(builderTotals.commissionTotal)}</p></div>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowBuilder(false)} className={buttonGhostClass}>Cancelar</button>
              <button type="submit" disabled={!leadId || items.length === 0} className={buttonPrimaryClass}>Criar Proposta</button>
            </div>
          </form>
        </div>
      )}

      {previewProposal && (
        <ProposalPreviewModal
          proposal={previewProposal}
          onClose={() => setPreviewId(null)}
        />
      )}
    </div>
  );
}

function ProposalPreviewModal({ proposal, onClose }: { proposal: SalesProposal; onClose: () => void }) {
  const totals = computeProposalTotals(proposal.items, proposal.extraDiscountPercent);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-violet-500/20 bg-white text-slate-900 p-8 space-y-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xl font-black text-violet-700">TYTO<span className="text-fuchsia-600">.code</span></p>
            <p className="text-xs text-slate-500 font-mono mt-1">Proposta {proposal.code}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-900"><X className="w-5 h-5" /></button>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="border border-violet-100 rounded-lg p-3">
            <p className="text-[10px] uppercase tracking-widest text-violet-600 font-bold">Cliente</p>
            <p className="font-bold">{proposal.companyName}</p>
            <p>{proposal.clientName}</p>
          </div>
          <div className="border border-violet-100 rounded-lg p-3">
            <p className="text-[10px] uppercase tracking-widest text-violet-600 font-bold">Vendedor</p>
            <p className="font-bold">{proposal.sellerName}</p>
            <p>Válida até {proposal.validUntil}</p>
          </div>
        </div>

        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-widest text-slate-500 border-b border-slate-200">
              <th className="py-2">Produto</th><th>Qtd.</th><th className="text-right">Valor</th><th className="text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {proposal.items.map((item) => {
              const net = item.unitPrice * item.quantity * (1 - item.discountPercent / 100);
              return (
                <tr key={item.id} className="border-b border-slate-100">
                  <td className="py-2">{item.productName}</td>
                  <td>{item.quantity}</td>
                  <td className="text-right">{formatCurrencyBRL(item.unitPrice)}</td>
                  <td className="text-right font-semibold">{formatCurrencyBRL(net)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="ml-auto w-64 space-y-1 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{formatCurrencyBRL(totals.grossTotal)}</span></div>
          <div className="flex justify-between text-rose-600"><span>Descontos</span><span>-{formatCurrencyBRL(totals.itemDiscountTotal + totals.extraDiscountAmount)}</span></div>
          <div className="flex justify-between text-lg font-black text-violet-700 border-t border-violet-200 pt-2 mt-1"><span>Total</span><span>{formatCurrencyBRL(totals.finalTotal)}</span></div>
        </div>

        <div className="text-xs text-slate-600 space-y-1 pt-3 border-t border-slate-100">
          <p><strong>Prazo:</strong> {proposal.term || '-'}</p>
          <p><strong>Pagamento:</strong> {proposal.paymentConditions || '-'}</p>
          {proposal.notes && <p><strong>Observações:</strong> {proposal.notes}</p>}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button onClick={() => openProposalPrintWindow(proposal)} className="inline-flex items-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white">
            <Printer className="w-3.5 h-3.5" /> Exportar PDF
          </button>
          <button
            onClick={() => navigator.clipboard.writeText(`${window.location.origin}/sales-hub/propostas/${proposal.shareToken}`)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-600 hover:bg-slate-50"
          >
            <Copy className="w-3.5 h-3.5" /> Copiar Link
          </button>
        </div>
      </div>
    </div>
  );
}
