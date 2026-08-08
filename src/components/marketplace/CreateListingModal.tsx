import type { ChangeEvent, FormEvent } from 'react';
import { Coins, Repeat, Store, Sparkles, User, Users, X } from 'lucide-react';
import type { MarketplaceBillingCadence, MarketplaceListingType, MarketplaceResourceKind } from '../../types/marketplace';

export interface CreateListingFormState {
  name: string;
  description: string;
  scope: 'PERSONAL' | 'TEAM';
  resourceKind: MarketplaceResourceKind;
  category: string;
  price: string;
  billingCadence: MarketplaceBillingCadence;
}

interface CreateListingModalProps {
  listingTab: MarketplaceListingType;
  form: CreateListingFormState;
  categoryOptions: string[];
  billingLabels: Record<MarketplaceBillingCadence, string>;
  isSubmitting: boolean;
  onInputChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
  onFieldChange: <K extends keyof CreateListingFormState>(field: K, value: CreateListingFormState[K]) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}

const RESOURCE_KIND_LABELS: Record<MarketplaceResourceKind, string> = {
  service: 'Serviço',
  digital_product: 'Produto Digital',
  license: 'Licenciamento',
};

const RESOURCE_KIND_OPTIONS = Object.keys(RESOURCE_KIND_LABELS) as MarketplaceResourceKind[];

/** Modal de criação de pedido/oferta — extraído de `Marketplace.jsx` pra isolar o formulário, com o campo novo `resourceKind` (serviço/produto digital/licenciamento). */
export default function CreateListingModal({
  listingTab,
  form,
  categoryOptions,
  billingLabels,
  isSubmitting,
  onInputChange,
  onFieldChange,
  onSubmit,
  onClose,
}: CreateListingModalProps) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl rounded-2xl border border-cyan-500/20 bg-[#08101f] shadow-[0_0_50px_rgba(6,182,212,0.15)] max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/10 p-5">
          <div className="flex gap-3 items-center">
            <div className="bg-cyan-500/10 p-2.5 rounded-xl border border-cyan-500/20">
              {listingTab === 'REQUEST' ? <Sparkles className="h-6 w-6 text-cyan-400" /> : <Store className="h-6 w-6 text-emerald-400" />}
            </div>
            <div>
              <h2 className="text-lg font-black uppercase tracking-wider text-white">
                {listingTab === 'REQUEST' ? 'Pedir recurso especial' : 'Oferecer um recurso'}
              </h2>
              <p className="text-slate-400 text-xs mt-0.5">
                {listingTab === 'REQUEST'
                  ? 'Ex.: servidor, consultoria ou infraestrutura extra.'
                  : 'Ex.: hospedagem no seu servidor, customização de itens digitais...'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Fechar modal"
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-white/5 hover:text-white disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-5 p-5">
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Tipo de recurso</label>
            <div className="flex bg-black/30 p-1 rounded-lg border border-white/10">
              {RESOURCE_KIND_OPTIONS.map((kind) => (
                <button
                  type="button"
                  key={kind}
                  onClick={() => onFieldChange('resourceKind', kind)}
                  className={`flex-1 px-2 py-2 rounded-md text-[11px] font-bold uppercase transition ${
                    form.resourceKind === kind ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {RESOURCE_KIND_LABELS[kind]}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {listingTab === 'REQUEST' ? 'Recurso desejado' : 'Recurso oferecido'}
            </label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={onInputChange}
              placeholder={listingTab === 'REQUEST' ? 'Ex: Servidor para reunião da equipe' : 'Ex: Hospedagem de sites no meu servidor'}
              required
              className="w-full rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-white outline-none transition-colors focus:border-cyan-500/50 placeholder-slate-600"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Descrição</label>
            <textarea
              name="description"
              value={form.description}
              onChange={onInputChange}
              placeholder="Descreva os detalhes, condições e o que está incluso..."
              required
              rows={3}
              className="w-full resize-none rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-white outline-none transition-colors focus:border-cyan-500/50 placeholder-slate-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Escopo</label>
              <div className="flex bg-black/30 p-1 rounded-lg border border-white/10">
                {(['PERSONAL', 'TEAM'] as const).map((scopeOption) => (
                  <button
                    type="button"
                    key={scopeOption}
                    onClick={() => onFieldChange('scope', scopeOption)}
                    className={`flex-1 flex items-center justify-center gap-1 px-2 py-2 rounded-md text-[11px] font-bold uppercase transition ${
                      form.scope === scopeOption ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {scopeOption === 'TEAM' ? <Users className="h-3 w-3" /> : <User className="h-3 w-3" />}
                    {scopeOption === 'PERSONAL' ? 'Pessoal' : 'Equipe'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Categoria</label>
              <select
                name="category"
                value={form.category}
                onChange={onInputChange}
                className="w-full rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-white outline-none focus:border-cyan-500/50"
              >
                {categoryOptions.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Cobrança</label>
              <div className="flex bg-black/30 p-1 rounded-lg border border-white/10">
                {(['once', 'monthly'] as const).map((cadenceOption) => (
                  <button
                    type="button"
                    key={cadenceOption}
                    onClick={() => onFieldChange('billingCadence', cadenceOption)}
                    className={`flex-1 flex items-center justify-center gap-1 px-2 py-2 rounded-md text-[11px] font-bold uppercase transition ${
                      form.billingCadence === cadenceOption ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {cadenceOption === 'monthly' ? <Repeat className="h-3 w-3" /> : <Coins className="h-3 w-3" />}
                    {billingLabels[cadenceOption]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Preço (Dracmas{form.billingCadence === 'monthly' ? '/mês' : ''})
              </label>
              <div className="relative">
                <Coins className="absolute left-3 top-1/2 -translate-y-1/2 text-yellow-500 h-4 w-4" />
                <input
                  type="number"
                  name="price"
                  value={form.price}
                  onChange={onInputChange}
                  placeholder="500"
                  min="1"
                  required
                  className="w-full pl-9 pr-3 rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-white outline-none focus:border-cyan-500/50 placeholder-slate-600"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-white/10 px-5 py-3 text-xs font-bold uppercase text-slate-400 transition-colors hover:bg-white/5 hover:text-white disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 text-xs font-black uppercase text-slate-950 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? 'Enviando...' : listingTab === 'REQUEST' ? 'Criar pedido' : 'Publicar oferta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
