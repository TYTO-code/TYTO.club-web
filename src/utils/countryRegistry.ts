import type { CountryOption } from '../constants/countries';

/** País cadastrado em runtime (`countries/{code}`), criado por um Conselheiro ao abrir a primeira Pólis dele. */
export interface RegisteredCountry {
  code: string;
  name: string;
}

/** Código de país: duas letras maiúsculas (ISO 3166-1 alfa-2). `GLOBAL` é sentinela e nunca é país. */
export function normalizeCountryCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidCountryCode(code: string): boolean {
  return /^[A-Z]{2}$/.test(code);
}

/** Bandeira a partir do código ISO ("AR" → 🇦🇷). Código inválido não ganha bandeira. */
export function flagEmoji(code: string): string {
  if (!isValidCountryCode(code)) return '🏳️';
  return String.fromCodePoint(...[...code].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65));
}

/** Rótulo no mesmo formato da lista fixa: "🇦🇷 Argentina (AR)". */
export function countryLabelFor(code: string, name: string): string {
  return `${flagEmoji(code)} ${name.trim()} (${code})`;
}

/**
 * Junta a lista fixa com os países cadastrados em runtime. A lista fixa vence quando o código repete, e o
 * `GLOBAL` continua por último (é o escopo "sem restrição", não um país).
 */
export function mergeCountryOptions(fixed: CountryOption[], registered: RegisteredCountry[]): CountryOption[] {
  const known = new Set(fixed.map((option) => option.code));
  const extras: CountryOption[] = [];
  for (const country of [...registered].sort((a, b) => a.name.localeCompare(b.name, 'pt'))) {
    if (known.has(country.code) || !isValidCountryCode(country.code) || !country.name.trim()) continue;
    known.add(country.code);
    extras.push({ code: country.code, label: countryLabelFor(country.code, country.name) });
  }
  const global = fixed.filter((option) => option.code === 'GLOBAL');
  return [...fixed.filter((option) => option.code !== 'GLOBAL'), ...extras, ...global];
}

/**
 * Reino que vira Metrópole de um país novo cadastrado ao criar uma Pólis (docs/COLONIAS_E_METROPOLES.md
 * Art. 2º), ou `undefined` se quem está na tela não pode cadastrar país.
 * - Conselheiro: só o próprio reino, se for pleno e estiver vendo o próprio reino (`foundingCountryCode`).
 * - Admin: o reino escolhido na lista de países vira a Metrópole (as regras do Firestore já aceitam admin).
 */
export function newCountryMetropole(input: {
  isAdmin: boolean;
  foundingCountryCode?: string;
  fixedCountry?: string;
  selectedCountry: string;
}): string | undefined {
  if (input.isAdmin) {
    const code = normalizeCountryCode(input.selectedCountry);
    return isValidCountryCode(code) ? code : undefined;
  }
  if (!input.foundingCountryCode) return undefined;
  return (input.fixedCountry ?? input.foundingCountryCode) === input.foundingCountryCode ? input.foundingCountryCode : undefined;
}
