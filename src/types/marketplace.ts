export type MarketplaceListingType = 'REQUEST' | 'OFFER';

/** Classificação de alto nível do recurso — a `resourceCategory` livre continua existindo como
 * sub-classificação (Infraestrutura, Suporte, etc). Documentos antigos sem este campo são tratados
 * como `'service'` (ver `resourceKindOf` em `src/pages/Marketplace.jsx`). */
export type MarketplaceResourceKind = 'service' | 'digital_product' | 'license';

export type MarketplaceBillingCadence = 'once' | 'monthly';

export type MarketplaceRequestStatus = 'OPEN' | 'PENDING_PAYMENT' | 'COMPLETED' | 'CANCELLED';
export type MarketplaceOfferStatus = 'ACTIVE' | 'CANCELLED';
export type MarketplaceListingStatus = MarketplaceRequestStatus | MarketplaceOfferStatus;

export interface MarketplaceListing {
  id: string;
  listingType: MarketplaceListingType;
  resourceKind?: MarketplaceResourceKind;
  resourceName: string;
  resourceDescription: string;
  resourceScope: 'PERSONAL' | 'TEAM';
  resourceCategory: string;
  priceInDracmas: number;
  billingCadence: MarketplaceBillingCadence;
  status: MarketplaceListingStatus;
  createdAt?: unknown;

  requesterId?: string;
  requesterName?: string;
  sellerId?: string;
  sellerName?: string;
  acceptedAt?: unknown;
  cancelledAt?: unknown;
  lastPaymentAt?: unknown;
  paidUntil?: unknown;

  offererId?: string;
  offererName?: string;
}

export interface MarketplacePurchase {
  id: string;
  listingId: string;
  buyerId: string;
  buyerName: string;
  offererId: string;
  billingCadence: MarketplaceBillingCadence;
  amount: number;
  status: 'active' | 'cancelled';
  purchasedAt?: unknown;
  lastPaymentAt?: unknown;
  paidUntil?: unknown;
  /** ID da transação devolvido por `transferDracmas` (backend) ou `LDG-...` quando financiado pelo Pote Nacional. */
  transactionId?: string;
  fundedByNationalPot?: boolean;
  /** Nome do item no momento da compra — denormalizado pra "Minhas Assinaturas" não precisar reler a listagem original. */
  listingName?: string;
}

/** Quem recebe os Dracmas no checkout — hoje só `'member'` é alcançável (o app não tem carteira de Equipe/Polis). */
export type CheckoutDestinationKind = 'member' | 'team' | 'institutional';

export interface CheckoutDestination {
  kind: CheckoutDestinationKind;
  uid: string;
  name: string;
}
