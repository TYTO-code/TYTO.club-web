/**
 * Regras puras do Marketplace. Hoje só uma: quando o dono encerra uma oferta (status CANCELLED) ele
 * pode excluí-la de vez. Oferta ativa não se exclui (primeiro se encerra), pedido não entra aqui
 * (o pedido tem o próprio fluxo de cancelamento) e só o dono apaga. Espelha o `allow delete` de
 * `marketplaceListings` em `firestore.rules`.
 */
export interface DeletableListing {
  listingType?: string;
  offererId?: string;
  status?: string;
}

export function canDeleteOffer(listing: DeletableListing | null | undefined, uid: string | null | undefined): boolean {
  if (!listing || !uid) return false;
  return listing.listingType === 'OFFER' && listing.offererId === uid && listing.status === 'CANCELLED';
}
