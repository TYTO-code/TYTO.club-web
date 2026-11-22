import type { CountryOption } from '../constants/countries';
import { formatDracmas } from './dracmas';

/**
 * Doação ao Pote Régio — só a parte de tela. Quem decide se a doação vale (reino, saldo, teto,
 * idempotência) é a TYTO.club-API (`domain/potDonations.ts`).
 */

/** Mesmo teto da API: protege contra erro de digitação. */
export const POT_DONATION_MAX = 1_000_000;

export interface DonatableKingdom {
  code: string;
  label: string;
  own: boolean;
}

/**
 * Reinos que aceitam doação: os que já têm Pote e o do próprio membro (mesma regra da API).
 * O reino do membro vem primeiro; os outros em ordem alfabética do nome.
 */
export function donatableKingdoms(potCodes: string[], ownCountryCode: string | null | undefined, options: CountryOption[]): DonatableKingdom[] {
  const own = ownCountryCode?.trim().toUpperCase() || null;
  const codes = new Set(potCodes.map((code) => code.toUpperCase()).filter((code) => /^[A-Z]{2}$/.test(code)));
  if (own && /^[A-Z]{2}$/.test(own)) codes.add(own);
  const labelOf = (code: string) => options.find((option) => option.code === code)?.label ?? code;
  return [...codes]
    .map((code) => ({ code, label: labelOf(code), own: code === own }))
    .sort((a, b) => (a.own === b.own ? a.label.localeCompare(b.label, 'pt-BR') : a.own ? -1 : 1));
}

/** Problema do valor da doação além do saldo (o saldo é checado por `amountProblem`). */
export function donationCapProblem(amount: number): string | null {
  return amount > POT_DONATION_MAX ? `O teto é ${formatDracmas(POT_DONATION_MAX)} por doação.` : null;
}

/** Identificador de uma doação: gerado uma vez ao revisar, reenviado igual se a requisição for repetida. */
export function newDonationRequestId(random: () => string = () => crypto.randomUUID()): string {
  return random().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
}
