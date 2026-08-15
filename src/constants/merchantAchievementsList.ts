import type { MerchantSale } from '../types/merchantSale';

export interface MerchantAchievementContext {
  merchantSales: MerchantSale[];
}

export interface MerchantAchievementDefinition {
  id: string;
  title: string;
  description: string;
  icon: string;
  checkCondition: (context: MerchantAchievementContext) => boolean;
}

function closedSales(sales: MerchantSale[]): MerchantSale[] {
  return sales.filter((sale) => sale.status === 'closed_won' || sale.status === 'delivered');
}

/**
 * Conquistas exclusivas do nicho de Mercador — avaliadas só contra o pipeline
 * de vendas dele (`merchantSales`), nunca contra XP/missões/Dracmas de
 * membro comum. Ver `merchantAchievementService.ts` (grava em
 * `unlockedMerchantAchievements`, campo separado de `unlockedAchievements`).
 */
export const merchantAchievementsList: MerchantAchievementDefinition[] = [
  {
    id: 'merchant_first_sale',
    title: 'Primeira Venda',
    description: 'Fechou sua primeira venda como Mercador da TYTO.',
    icon: '🤝',
    checkCondition: ({ merchantSales }) => closedSales(merchantSales).length >= 1,
  },
  {
    id: 'merchant_five_sales',
    title: 'Vendedor Consistente',
    description: 'Fechou 5 vendas.',
    icon: '📈',
    checkCondition: ({ merchantSales }) => closedSales(merchantSales).length >= 5,
  },
  {
    id: 'merchant_twenty_sales',
    title: 'Mercador de Elite',
    description: 'Fechou 20 vendas.',
    icon: '🏆',
    checkCondition: ({ merchantSales }) => closedSales(merchantSales).length >= 20,
  },
  {
    id: 'merchant_diversified_portfolio',
    title: 'Portfólio Diversificado',
    description: 'Fechou vendas de SaaS e de Softhouse.',
    icon: '🧩',
    checkCondition: ({ merchantSales }) => {
      const kinds = new Set(closedSales(merchantSales).map((sale) => sale.kind));
      return kinds.has('saas_subscription') && kinds.has('softhouse_service');
    },
  },
  {
    id: 'merchant_big_deal',
    title: 'Grande Negócio',
    description: 'Fechou uma venda de R$ 20.000 ou mais em um único contrato.',
    icon: '💼',
    checkCondition: ({ merchantSales }) => closedSales(merchantSales).some((sale) => sale.amount >= 20000),
  },
  {
    id: 'merchant_50k_revenue',
    title: 'Cinquenta Mil',
    description: 'Acumulou R$ 50.000 em vendas fechadas.',
    icon: '💰',
    checkCondition: ({ merchantSales }) =>
      closedSales(merchantSales).reduce((sum, sale) => sum + (sale.amount || 0), 0) >= 50000,
  },
  {
    id: 'merchant_250k_revenue',
    title: 'Máquina de Vendas',
    description: 'Acumulou R$ 250.000 em vendas fechadas.',
    icon: '🚀',
    checkCondition: ({ merchantSales }) =>
      closedSales(merchantSales).reduce((sum, sale) => sum + (sale.amount || 0), 0) >= 250000,
  },
  {
    id: 'merchant_active_pipeline',
    title: 'Pipeline Aquecido',
    description: 'Tem 3 ou mais negócios em prospecção ou negociação ao mesmo tempo.',
    icon: '🔥',
    checkCondition: ({ merchantSales }) =>
      merchantSales.filter((sale) => sale.status === 'prospect' || sale.status === 'negotiating').length >= 3,
  },
];
