import type { BillingModel, ProposalItem } from '../types/salesHub';

export interface CalculatorParams {
  unitPrice: number;
  quantity: number;
  discountPercent: number;
  billingModel: BillingModel;
  commissionPercent: number;
  taxPercent: number;
  termMonths: number;
}

export interface CalculatorResult {
  grossPrice: number;
  discountAmount: number;
  finalPrice: number;
  taxAmount: number;
  netPrice: number;
  recurringRevenue: number;
  totalRevenue: number;
  commissionAmount: number;
  commissionMonthlyEstimate: number;
  commissionAnnualEstimate: number;
}

/** Calculadora comercial de um único produto: usada pelo módulo "Calculadora" e como preview rápido no catálogo. */
export function calculateProductPricing(params: CalculatorParams): CalculatorResult {
  const grossPrice = params.unitPrice * params.quantity;
  const discountAmount = grossPrice * (params.discountPercent / 100);
  const finalPrice = grossPrice - discountAmount;
  const taxAmount = finalPrice * (params.taxPercent / 100);
  const netPrice = finalPrice - taxAmount;

  const recurringRevenue =
    params.billingModel === 'mensal' ? finalPrice : params.billingModel === 'anual' ? finalPrice / 12 : 0;

  const termMonths = Math.max(1, params.termMonths || 12);
  const totalRevenue =
    params.billingModel === 'mensal' ? finalPrice * termMonths : params.billingModel === 'anual' ? finalPrice : finalPrice;

  const commissionAmount = finalPrice * (params.commissionPercent / 100);
  const commissionMonthlyEstimate = recurringRevenue * (params.commissionPercent / 100);
  const commissionAnnualEstimate =
    params.billingModel === 'unico' || params.billingModel === 'sob_consulta'
      ? commissionAmount
      : commissionMonthlyEstimate * 12;

  return {
    grossPrice,
    discountAmount,
    finalPrice,
    taxAmount,
    netPrice,
    recurringRevenue,
    totalRevenue,
    commissionAmount,
    commissionMonthlyEstimate,
    commissionAnnualEstimate,
  };
}

export interface ProposalTotals {
  grossTotal: number;
  itemDiscountTotal: number;
  extraDiscountAmount: number;
  finalTotal: number;
  recurringMonthly: number;
  recurringAnnual: number;
  commissionTotal: number;
}

/** Totais agregados de uma proposta com múltiplos itens: aplica o desconto geral proporcionalmente sobre receita recorrente e comissão. */
export function computeProposalTotals(
  items: Pick<ProposalItem, 'unitPrice' | 'quantity' | 'discountPercent' | 'commissionPercent' | 'billingModel'>[],
  extraDiscountPercent: number
): ProposalTotals {
  let grossTotal = 0;
  let itemDiscountTotal = 0;
  let netAfterItemDiscount = 0;
  let commissionBeforeExtra = 0;
  let recurringMonthly = 0;

  for (const item of items) {
    const gross = item.unitPrice * item.quantity;
    const itemDiscount = gross * (item.discountPercent / 100);
    const net = gross - itemDiscount;

    grossTotal += gross;
    itemDiscountTotal += itemDiscount;
    netAfterItemDiscount += net;
    commissionBeforeExtra += net * (item.commissionPercent / 100);

    if (item.billingModel === 'mensal') recurringMonthly += net;
    if (item.billingModel === 'anual') recurringMonthly += net / 12;
  }

  const extraDiscountAmount = netAfterItemDiscount * (extraDiscountPercent / 100);
  const finalTotal = netAfterItemDiscount - extraDiscountAmount;
  const shrink = netAfterItemDiscount > 0 ? finalTotal / netAfterItemDiscount : 1;

  return {
    grossTotal,
    itemDiscountTotal,
    extraDiscountAmount,
    finalTotal,
    recurringMonthly: recurringMonthly * shrink,
    recurringAnnual: recurringMonthly * shrink * 12,
    commissionTotal: commissionBeforeExtra * shrink,
  };
}

export function formatCurrencyBRL(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
