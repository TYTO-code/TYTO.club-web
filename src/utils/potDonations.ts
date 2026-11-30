import { formatDracmas } from './dracmas';

/**
 * Doação ao Pote Régio — só a parte de tela. Quem decide se a doação vale (reino, saldo, teto,
 * idempotência) é a TYTO.club-API (`domain/potDonations.ts`).
 */

/** Mesmo teto da API: protege contra erro de digitação. */
export const POT_DONATION_MAX = 1_000_000;

/**
 * O reino aceita doação se já tem Pote ou é o reino do próprio membro (mesma regra da API,
 * `canDonateToPot`). Sem isso o botão nem aparece no mapa.
 */
export function kingdomAcceptsDonation(code: string | undefined, potCodes: string[], ownCountryCode: string | null | undefined): boolean {
  const target = code?.trim().toUpperCase();
  if (!target || !/^[A-Z]{2}$/.test(target)) return false;
  if (ownCountryCode?.trim().toUpperCase() === target) return true;
  return potCodes.some((potCode) => potCode.toUpperCase() === target);
}

/** Problema do valor da doação além do saldo (o saldo é checado por `amountProblem`). */
export function donationCapProblem(amount: number): string | null {
  return amount > POT_DONATION_MAX ? `O teto é ${formatDracmas(POT_DONATION_MAX)} por doação.` : null;
}

/** Identificador de uma doação: gerado uma vez ao revisar, reenviado igual se a requisição for repetida. */
export function newDonationRequestId(random: () => string = () => crypto.randomUUID()): string {
  return random().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
}
