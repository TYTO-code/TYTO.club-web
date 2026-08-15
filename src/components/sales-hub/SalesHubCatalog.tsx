import { useMemo, useState } from 'react';
import {
  LayoutGrid, Wallet, Bot, Globe, Smartphone, Plug, Sparkles, Wrench, Package as PackageIcon,
  Plus, X, Pencil, Ban, CheckCircle2, FileOutput,
} from 'lucide-react';
import { useSalesHub, addProduct, updateProduct } from '../../hooks/useSalesHub';
import { useSalesHubSession } from '../../hooks/useSalesHubSession';
import { BILLING_MODEL_LABELS } from '../../types/salesHub';
import type { SalesProduct, ProductCategory, BillingModel } from '../../types/salesHub';
import { formatCurrencyBRL } from '../../utils/salesHubCalc';
import SalesHubTopbar from './SalesHubTopbar';
import { Badge, buttonGhostClass, buttonPrimaryClass, EmptyState, inputClass, labelClass } from './SalesHubUI';

const ICON_MAP: Record<string, typeof LayoutGrid> = {
  LayoutGrid, Wallet, Bot, Globe, Smartphone, Plug, Sparkles, Wrench,
};

function resolveIcon(name: string) {
  return ICON_MAP[name] ?? PackageIcon;
}

function emptyProductDraft(): Omit<SalesProduct, 'id'> {
  return {
    name: '',
    category: 'saas',
    subCategory: '',
    description: '',
    icon: 'Sparkles',
    basePrice: 0,
    billingModel: 'mensal',
    features: [],
    benefits: [],
    targetAudience: '',
    relatedMaterialIds: [],
    active: true,
    commissionPercent: 10,
  };
}

interface SalesHubCatalogProps {
  onUseInProposal: (productId: string) => void;
}

export default function SalesHubCatalog({ onUseInProposal }: SalesHubCatalogProps) {
  const data = useSalesHub();
  const session = useSalesHubSession();
  const [categoryFilter, setCategoryFilter] = useState<'todos' | ProductCategory>('todos');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState(emptyProductDraft());
  const [featuresInput, setFeaturesInput] = useState('');
  const [benefitsInput, setBenefitsInput] = useState('');

  const visibleProducts = useMemo(() => {
    let products = data.products;
    if (categoryFilter !== 'todos') products = products.filter((p) => p.category === categoryFilter);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      products = products.filter((p) => p.name.toLowerCase().includes(q) || p.subCategory.toLowerCase().includes(q));
    }
    return products;
  }, [data.products, categoryFilter, search]);

  const openCreate = () => {
    setEditingId(null);
    setDraft(emptyProductDraft());
    setFeaturesInput('');
    setBenefitsInput('');
    setShowForm(true);
  };

  const openEdit = (product: SalesProduct) => {
    setEditingId(product.id);
    setDraft(product);
    setFeaturesInput(product.features.join(', '));
    setBenefitsInput(product.benefits.join(', '));
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...draft,
      features: featuresInput.split(',').map((f) => f.trim()).filter(Boolean),
      benefits: benefitsInput.split(',').map((b) => b.trim()).filter(Boolean),
    };
    if (editingId) updateProduct(editingId, payload);
    else addProduct(payload);
    setShowForm(false);
  };

  return (
    <div className="flex flex-col h-full">
      <SalesHubTopbar title="Produtos e Serviços" searchValue={search} onSearchChange={setSearch} searchPlaceholder="Buscar produto..." />

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          {(['todos', 'saas', 'softhouse'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border transition-colors ${
                categoryFilter === cat ? 'bg-violet-500/15 border-violet-500/40 text-violet-300' : 'border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {cat === 'todos' ? 'Todos' : cat === 'saas' ? 'SaaS' : 'Softhouse'}
            </button>
          ))}
          <div className="flex-1" />
          {session.canManageCatalog && (
            <button onClick={openCreate} className={buttonPrimaryClass}><Plus className="w-3.5 h-3.5" /> Novo Produto</button>
          )}
        </div>

        {visibleProducts.length === 0 ? (
          <EmptyState message="Nenhum produto encontrado." />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleProducts.map((product) => {
              const Icon = resolveIcon(product.icon);
              return (
                <div key={product.id} className={`rounded-xl border p-4 space-y-3 ${product.active ? 'border-white/10 bg-white/[0.03]' : 'border-white/5 bg-white/[0.01] opacity-60'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="p-2 rounded-lg bg-violet-500/10 border border-violet-500/20 text-violet-300 shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">{product.name}</p>
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider">{product.subCategory}</p>
                      </div>
                    </div>
                    <Badge label={product.category === 'saas' ? 'SaaS' : 'Softhouse'} tone={product.category === 'saas' ? 'violet' : 'cyan'} />
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">{product.description}</p>

                  <div className="flex items-center justify-between">
                    <span className="text-lg font-black text-emerald-400">{formatCurrencyBRL(product.basePrice)}</span>
                    <span className="text-[10px] text-slate-500 uppercase">{BILLING_MODEL_LABELS[product.billingModel]}</span>
                  </div>

                  {product.features.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {product.features.slice(0, 3).map((feature) => <Badge key={feature} label={feature} tone="slate" />)}
                    </div>
                  )}

                  <p className="text-[10px] text-slate-500">Público-alvo: {product.targetAudience}</p>

                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <span className="text-[10px] font-mono text-amber-400">Comissão: {product.commissionPercent}%</span>
                    {!product.active && <Badge label="Inativo" tone="rose" />}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button onClick={() => onUseInProposal(product.id)} className={`${buttonGhostClass} flex-1`}>
                      <FileOutput className="w-3.5 h-3.5" /> Usar em Proposta
                    </button>
                    {session.canManageCatalog && (
                      <>
                        <button onClick={() => openEdit(product)} className={buttonGhostClass}><Pencil className="w-3.5 h-3.5" /></button>
                        <button onClick={() => updateProduct(product.id, { active: !product.active })} className={buttonGhostClass}>
                          {product.active ? <Ban className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <form onSubmit={handleSubmit} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-violet-500/20 bg-[#0a0210] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black uppercase tracking-wider text-white">{editingId ? 'Editar Produto' : 'Novo Produto'}</h3>
              <button type="button" onClick={() => setShowForm(false)} className="text-slate-500 hover:text-white"><X className="w-5 h-5" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className={labelClass}>Nome *</label>
                <input required className={inputClass} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              </div>
              <div>
                <label className={labelClass}>Categoria</label>
                <select className={inputClass} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as ProductCategory })}>
                  <option value="saas">SaaS</option>
                  <option value="softhouse">Softhouse</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Subcategoria</label>
                <input className={inputClass} value={draft.subCategory} onChange={(e) => setDraft({ ...draft, subCategory: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Descrição</label>
                <textarea className={`${inputClass} min-h-[70px]`} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
              </div>
              <div>
                <label className={labelClass}>Ícone</label>
                <select className={inputClass} value={draft.icon} onChange={(e) => setDraft({ ...draft, icon: e.target.value })}>
                  {Object.keys(ICON_MAP).map((iconName) => <option key={iconName} value={iconName}>{iconName}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClass}>Preço inicial (R$)</label>
                <input type="number" min={0} className={inputClass} value={draft.basePrice} onChange={(e) => setDraft({ ...draft, basePrice: Number(e.target.value) })} />
              </div>
              <div>
                <label className={labelClass}>Modelo de cobrança</label>
                <select className={inputClass} value={draft.billingModel} onChange={(e) => setDraft({ ...draft, billingModel: e.target.value as BillingModel })}>
                  {(Object.keys(BILLING_MODEL_LABELS) as BillingModel[]).map((model) => (
                    <option key={model} value={model}>{BILLING_MODEL_LABELS[model]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Comissão do vendedor (%): controlado pela administração</label>
                <input type="number" min={0} max={100} className={inputClass} value={draft.commissionPercent} onChange={(e) => setDraft({ ...draft, commissionPercent: Number(e.target.value) })} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Público-alvo</label>
                <input className={inputClass} value={draft.targetAudience} onChange={(e) => setDraft({ ...draft, targetAudience: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Recursos (separados por vírgula)</label>
                <input className={inputClass} value={featuresInput} onChange={(e) => setFeaturesInput(e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Benefícios (separados por vírgula)</label>
                <input className={inputClass} value={benefitsInput} onChange={(e) => setBenefitsInput(e.target.value)} />
              </div>
              <label className="sm:col-span-2 flex items-center gap-2 text-xs text-slate-300">
                <input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />
                Produto ativo (visível para os vendedores)
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className={buttonGhostClass}>Cancelar</button>
              <button type="submit" className={buttonPrimaryClass}>{editingId ? 'Salvar' : 'Criar Produto'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
