export type MerchantSaleKind = 'saas_subscription' | 'softhouse_service';

export type MerchantSaleStatus =
  | 'prospect'
  | 'negotiating'
  | 'closed_won'
  | 'closed_lost'
  | 'in_progress'
  | 'delivered';

export interface MerchantSale {
  id: string;
  merchantUid: string;
  merchantName: string;
  kind: MerchantSaleKind;
  clientName: string;
  description?: string;
  amount: number;
  currency?: string;
  status: MerchantSaleStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}
