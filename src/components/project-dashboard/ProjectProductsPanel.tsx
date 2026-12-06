import { useEffect, useState } from 'react';
import { ExternalLink, Eye, EyeOff, Loader2, MessageSquareQuote, Package, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useAlertModal } from '../AlertModalProvider';
import {
  createProjectProduct,
  deleteProjectProduct,
  listProjectProducts,
  updateProjectProduct,
} from '../../services/projectProductService';
import { STATUS_LABEL } from '../../utils/products';
import {
  EMPTY_PRODUCT_FORM,
  authorshipLine,
  formFromProduct,
  payloadFromForm,
  type ProjectProduct,
  type ProjectProductForm,
} from '../../utils/projectProducts';
import type { ProductStatus } from '../../data/products';
import SalesVoicePanel from '../council/SalesVoicePanel';

interface ProjectProductsPanelProps {
  projectId: string;
  projectTitle: string;
  /** Só muda o que aparece; quem decide de verdade é a API (líder, sócio ou admin). */
  canManage: boolean;
}

const inputClass =
  'w-full rounded-lg bg-tyto-panel border border-white/10 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-amber-500/40';
const labelClass = 'block text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-1';

const STATUS_STYLE: Record<ProductStatus, string> = {
  disponivel: 'border-emerald-500/40 text-emerald-300',
  beta: 'border-amber-500/40 text-amber-300',
  desenvolvimento: 'border-slate-500/40 text-slate-400',
};

export default function ProjectProductsPanel({ projectId, projectTitle, canManage }: ProjectProductsPanelProps) {
  const { showAlert, showConfirm } = useAlertModal();
  const [products, setProducts] = useState<ProjectProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState<ProjectProductForm>(EMPTY_PRODUCT_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [voiceOpenId, setVoiceOpenId] = useState<string | null>(null);

  // O painel é montado com `key={projectId}`: trocar de projeto recomeça o estado do zero.
  useEffect(() => {
    let cancelled = false;
    listProjectProducts(projectId)
      .then((rows) => {
        if (!cancelled) setProducts(rows);
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : 'Não foi possível carregar os produtos.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const change = <K extends keyof ProjectProductForm>(key: K, value: ProjectProductForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const cancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_PRODUCT_FORM);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = payloadFromForm(form);
      if (editingId) {
        const saved = await updateProjectProduct(projectId, editingId, payload);
        setProducts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
      } else {
        const saved = await createProjectProduct(projectId, payload);
        setProducts((prev) => [...prev, saved]);
      }
      cancelEdit();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível salvar o produto.', { type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const togglePublic = async (product: ProjectProduct) => {
    setBusyId(product.id);
    try {
      const saved = await updateProjectProduct(projectId, product.id, { public: !product.public });
      setProducts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível mudar a visibilidade.', { type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (product: ProjectProduct) => {
    const confirmed = await showConfirm(`Apagar o produto "${product.name}"? Ele some também da página pública.`, {
      tone: 'danger',
      confirmLabel: 'Apagar',
    });
    if (!confirmed) return;
    setBusyId(product.id);
    try {
      await deleteProjectProduct(projectId, product.id);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      if (editingId === product.id) cancelEdit();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível apagar o produto.', { type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-black text-white uppercase tracking-wider">Produtos</h2>
        <p className="text-xs font-mono text-slate-400">
          O que a equipe de {projectTitle} constrói. Os marcados como públicos aparecem na página{' '}
          <a href="/produtos" target="_blank" rel="noopener noreferrer" className="text-amber-300 underline">
            Produtos TYTO
          </a>
          , sem login.
        </p>
      </div>

      {canManage && (
        <form onSubmit={handleSubmit} className="p-6 space-y-4 cmd-card">
          <h3 className="text-xs font-mono uppercase tracking-widest text-slate-200 flex items-center gap-2">
            {editingId ? <Pencil className="w-4 h-4 text-amber-400" /> : <Plus className="w-4 h-4 text-amber-400" />}
            {editingId ? 'Editar produto' : 'Novo produto'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="product-name" className={labelClass}>Nome</label>
              <input id="product-name" className={inputClass} value={form.name} maxLength={60} required onChange={(e) => change('name', e.target.value)} placeholder="Ex.: EngScan App" />
            </div>
            <div>
              <label htmlFor="product-status" className={labelClass}>Status</label>
              <select id="product-status" className={inputClass} value={form.status} onChange={(e) => change('status', e.target.value as ProductStatus)}>
                {(Object.keys(STATUS_LABEL) as ProductStatus[]).map((status) => (
                  <option key={status} value={status}>{STATUS_LABEL[status]}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label htmlFor="product-tagline" className={labelClass}>Frase curta</label>
              <input id="product-tagline" className={inputClass} value={form.tagline} maxLength={100} onChange={(e) => change('tagline', e.target.value)} placeholder="O que é, em uma linha" />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="product-description" className={labelClass}>Descrição</label>
              <textarea id="product-description" className={`${inputClass} min-h-[88px]`} value={form.description} maxLength={600} onChange={(e) => change('description', e.target.value)} placeholder="Para quem é e o que resolve (até 600 caracteres)" />
            </div>
            <div>
              <label htmlFor="product-highlights" className={labelClass}>Destaques (separados por vírgula, até 5)</label>
              <input id="product-highlights" className={inputClass} value={form.highlights} onChange={(e) => change('highlights', e.target.value)} placeholder="Ex.: IA, Relatórios, Offline" />
            </div>
            <div>
              <label htmlFor="product-url" className={labelClass}>Link (opcional, https://)</label>
              <input id="product-url" type="url" className={inputClass} value={form.url} onChange={(e) => change('url', e.target.value)} placeholder="https://" />
            </div>
          </div>
          <fieldset className="space-y-4 rounded-lg border border-white/10 p-4">
            <legend className="px-2 text-[10px] font-mono uppercase tracking-widest text-amber-300">
              Dados de venda (lidos pelo agente de vendas, nunca públicos)
            </legend>
            <div>
              <label htmlFor="product-audience" className={labelClass}>Público indicado</label>
              <input id="product-audience" className={inputClass} value={form.audience} maxLength={200} onChange={(e) => change('audience', e.target.value)} placeholder="Ex.: pequenas construtoras" />
            </div>
            <div>
              <label htmlFor="product-plans" className={labelClass}>Planos e preços (um por linha: nome | preço | descrição)</label>
              <textarea id="product-plans" className={`${inputClass} min-h-[88px] font-mono`} value={form.plans} onChange={(e) => change('plans', e.target.value)} placeholder={'Básico | R$ 49/mês | 1 usuário\nPro | R$ 99/mês | 5 usuários'} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="product-plans-url" className={labelClass}>Página de planos (https://)</label>
                <input id="product-plans-url" type="url" className={inputClass} value={form.plansUrl} onChange={(e) => change('plansUrl', e.target.value)} placeholder="https://" />
              </div>
              <div>
                <label htmlFor="product-support" className={labelClass}>Contato de suporte</label>
                <input id="product-support" className={inputClass} value={form.supportContact} maxLength={200} onChange={(e) => change('supportContact', e.target.value)} placeholder="E-mail ou link do suporte" />
              </div>
            </div>
            <div>
              <label htmlFor="product-purchase" className={labelClass}>Consulta de compra do seu sistema (https://, opcional)</label>
              <input id="product-purchase" type="url" className={inputClass} value={form.purchaseStatusUrl} onChange={(e) => change('purchaseStatusUrl', e.target.value)} placeholder="https://" />
              <p className="mt-1 text-[10px] font-mono text-slate-500">O agente pergunta aqui o estado da assinatura pelo WhatsApp do cliente. O endereço não é divulgado.</p>
            </div>
            <div>
              <label htmlFor="product-rules" className={labelClass}>Regras comerciais (o agente só repassa o que estiver aqui)</label>
              <textarea id="product-rules" className={`${inputClass} min-h-[88px]`} value={form.commercialRules} maxLength={1000} onChange={(e) => change('commercialRules', e.target.value)} placeholder="Descontos, condições, limites, o que não oferecer" />
            </div>
          </fieldset>
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={form.public} onChange={(e) => change('public', e.target.checked)} className="accent-amber-500" />
            Mostrar na página pública de produtos
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-black transition-colors">
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {editingId ? 'Salvar alterações' : 'Adicionar produto'}
            </button>
            {editingId && (
              <button type="button" onClick={cancelEdit} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-300 hover:text-white">
                <X className="w-3.5 h-3.5" /> Cancelar
              </button>
            )}
          </div>
        </form>
      )}

      <div className="p-5 space-y-4 cmd-card">
        <h3 className="text-xs font-mono uppercase tracking-widest text-slate-200 flex items-center gap-2">
          <Package className="w-4 h-4 text-amber-400" /> Produtos do projeto ({products.length})
        </h3>

        {loading ? (
          <p className="text-xs font-mono text-slate-600 italic">Carregando...</p>
        ) : loadError ? (
          <p role="alert" className="text-xs font-mono text-rose-300">{loadError}</p>
        ) : products.length === 0 ? (
          <p className="text-xs font-mono text-slate-600 italic">
            {canManage ? 'Nenhum produto ainda. Cadastre o primeiro acima.' : 'O líder ou os sócios ainda não cadastraram produtos.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            {products.map((product) => (
              <article key={product.id} className="p-4 cmd-card flex flex-col gap-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white">{product.name}</p>
                    {product.tagline && <p className="text-xs text-slate-400">{product.tagline}</p>}
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className={`rounded border px-2 py-0.5 text-[10px] font-mono ${STATUS_STYLE[product.status]}`}>{STATUS_LABEL[product.status]}</span>
                    <span className={`text-[10px] font-mono ${product.public ? 'text-emerald-400' : 'text-slate-500'}`}>
                      {product.public ? 'Público' : 'Só a equipe'}
                    </span>
                  </div>
                </div>
                {product.description && <p className="text-xs text-slate-400 leading-relaxed">{product.description}</p>}
                {authorshipLine(product) && (
                  <p className="text-[10px] font-mono text-slate-500">{authorshipLine(product)}</p>
                )}
                {product.highlights.length > 0 && (
                  <ul className="flex flex-wrap gap-1.5">
                    {product.highlights.map((h) => (
                      <li key={h} className="rounded bg-white/5 px-2 py-0.5 text-[10px] font-mono text-slate-300">{h}</li>
                    ))}
                  </ul>
                )}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {product.url && (
                    <a href={product.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-amber-300 hover:text-amber-200">
                      <ExternalLink className="w-3.5 h-3.5" /> Abrir
                    </a>
                  )}
                  {canManage && (
                    <>
                      <button type="button" onClick={() => { setEditingId(product.id); setForm(formFromProduct(product)); }} className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white">
                        <Pencil className="w-3.5 h-3.5" /> Editar
                      </button>
                      <button type="button" disabled={busyId === product.id} onClick={() => togglePublic(product)} className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white disabled:opacity-50">
                        {product.public ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        {product.public ? 'Tirar da página pública' : 'Mostrar na página pública'}
                      </button>
                      <button type="button" onClick={() => setVoiceOpenId(voiceOpenId === product.id ? null : product.id)} className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white">
                        <MessageSquareQuote className="w-3.5 h-3.5" /> Tom de voz do agente
                      </button>
                      <button type="button" disabled={busyId === product.id} onClick={() => remove(product)} className="inline-flex items-center gap-1 text-xs text-rose-300 hover:text-rose-200 disabled:opacity-50">
                        <Trash2 className="w-3.5 h-3.5" /> Apagar
                      </button>
                    </>
                  )}
                </div>
                {canManage && voiceOpenId === product.id && <SalesVoicePanel scope={product.id} />}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
