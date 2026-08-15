import { useMemo, useState } from 'react';
import { Calculator as CalculatorIcon, Lock } from 'lucide-react';
import { useSalesHub } from '../../hooks/useSalesHub';
import { BILLING_MODEL_LABELS } from '../../types/salesHub';
import { calculateProductPricing, formatCurrencyBRL } from '../../utils/salesHubCalc';
import SalesHubTopbar from './SalesHubTopbar';
import { SectionCard, StatTile, inputClass, labelClass } from './SalesHubUI';

export default function SalesHubCalculator() {
  const data = useSalesHub();
  const activeProducts = useMemo(() => data.products.filter((p) => p.active), [data.products]);

  const [productId, setProductId] = useState(activeProducts[0]?.id ?? '');
  const [quantity, setQuantity] = useState(1);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [taxPercent, setTaxPercent] = useState(0);
  const [termMonths, setTermMonths] = useState(12);
  const [customUnitPrice, setCustomUnitPrice] = useState<number | null>(null);

  const product = activeProducts.find((p) => p.id === productId) ?? activeProducts[0] ?? null;

  const result = useMemo(() => {
    if (!product) return null;
    return calculateProductPricing({
      unitPrice: customUnitPrice ?? product.basePrice,
      quantity,
      discountPercent,
      billingModel: product.billingModel,
      commissionPercent: product.commissionPercent,
      taxPercent,
      termMonths,
    });
  }, [product, customUnitPrice, quantity, discountPercent, taxPercent, termMonths]);

  return (
    <div className="flex flex-col h-full">
      <SalesHubTopbar title="Calculadora de Preço e Comissão" />

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {!product ? (
          <p className="text-sm text-slate-400">Nenhum produto ativo no catálogo.</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-6">
            <SectionCard icon={CalculatorIcon} title="Parâmetros da Venda" description="Escolha o produto e ajuste quantidade, plano e desconto">
              <div className="space-y-3">
                <div>
                  <label className={labelClass}>Produto/Serviço</label>
                  <select
                    className={inputClass}
                    value={productId || product.id}
                    onChange={(e) => { setProductId(e.target.value); setCustomUnitPrice(null); }}
                  >
                    {activeProducts.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Quantidade</label>
                    <input type="number" min={1} className={inputClass} value={quantity} onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))} />
                  </div>
                  <div>
                    <label className={labelClass}>Plano/Período</label>
                    <input className={inputClass} value={BILLING_MODEL_LABELS[product.billingModel]} disabled />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Valor unitário (R$)</label>
                  <input
                    type="number"
                    min={0}
                    className={inputClass}
                    value={customUnitPrice ?? product.basePrice}
                    onChange={(e) => setCustomUnitPrice(Number(e.target.value))}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Desconto (%)</label>
                    <input type="number" min={0} max={100} className={inputClass} value={discountPercent} onChange={(e) => setDiscountPercent(Number(e.target.value))} />
                  </div>
                  <div>
                    <label className={labelClass}>Impostos/taxas (%): opcional</label>
                    <input type="number" min={0} max={100} className={inputClass} value={taxPercent} onChange={(e) => setTaxPercent(Number(e.target.value))} />
                  </div>
                </div>

                {product.billingModel === 'mensal' && (
                  <div>
                    <label className={labelClass}>Prazo do contrato (meses)</label>
                    <input type="number" min={1} className={inputClass} value={termMonths} onChange={(e) => setTermMonths(Math.max(1, Number(e.target.value)))} />
                  </div>
                )}

                <div className="flex items-center gap-2 rounded-lg border border-amber-500/20 bg-amber-500/10 p-3 text-[11px] text-amber-300">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  Comissão deste produto: <strong>{product.commissionPercent}%</strong>: definida pela administração, não editável aqui.
                </div>
              </div>
            </SectionCard>

            {result && (
              <SectionCard title="Resultado" description="Cálculo automático de preço e comissão">
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <StatTile label="Preço Bruto" value={formatCurrencyBRL(result.grossPrice)} />
                  <StatTile label="Desconto" value={formatCurrencyBRL(result.discountAmount)} tone="rose" />
                  <StatTile label="Preço Final" value={formatCurrencyBRL(result.finalPrice)} tone="violet" />
                  <StatTile label="Impostos/Taxas" value={formatCurrencyBRL(result.taxAmount)} tone="amber" />
                  <StatTile label="Receita Recorrente (mensal)" value={formatCurrencyBRL(result.recurringRevenue)} tone="slate" />
                  <StatTile label="Receita Total do Contrato" value={formatCurrencyBRL(result.totalRevenue)} tone="emerald" />
                </div>

                <div className="rounded-xl border border-violet-500/30 bg-gradient-to-br from-violet-950/60 to-fuchsia-950/30 p-5 space-y-3">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-violet-300">Comissão do Vendedor</p>
                  <p className="text-3xl font-black text-white">{formatCurrencyBRL(result.commissionAmount)}</p>
                  <p className="text-xs text-slate-400">
                    {product.commissionPercent}% sobre {formatCurrencyBRL(result.finalPrice)}
                  </p>
                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10">
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-widest text-slate-500">Comissão Estimada Mensal</p>
                      <p className="text-sm font-black text-emerald-400">{formatCurrencyBRL(result.commissionMonthlyEstimate)}</p>
                    </div>
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-widest text-slate-500">Comissão Estimada Anual</p>
                      <p className="text-sm font-black text-emerald-400">{formatCurrencyBRL(result.commissionAnnualEstimate)}</p>
                    </div>
                  </div>
                </div>
              </SectionCard>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
