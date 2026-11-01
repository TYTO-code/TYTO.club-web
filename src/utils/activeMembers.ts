/**
 * Regras de "membro ativo" usadas pelos painéis do Conselho e da CMT: contas de Mercador não são
 * cidadãos da estrutura territorial e contas suspensas não contam. Funções puras sobre os dados
 * crus de `users/{uid}`, para que o hook possa ler a coleção uma vez só e derivar tudo daqui.
 */
export interface RawUser {
  id: string;
  data: Record<string, unknown>;
}

export interface HolderBalance {
  id: string;
  name?: string;
  dracmas: number;
}

function isActive(data: Record<string, unknown>): boolean {
  return data.accountType !== 'merchant' && data.suspended !== true;
}

/** Membros ativos por país; ignora o sentinela 'GLOBAL', que nunca é um país de fato. */
export function countActiveMembersByCountry(users: RawUser[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const { data } of users) {
    if (!isActive(data)) continue;
    const countryCode = typeof data.countryCode === 'string' ? data.countryCode.trim().toUpperCase() : '';
    if (!countryCode || countryCode === 'GLOBAL') continue;
    counts[countryCode] = (counts[countryCode] ?? 0) + 1;
  }
  return counts;
}

/** Saldo de Dracmas de cada membro ativo (o "circulante" da composição da oferta). */
export function activeHolderBalances(users: RawUser[]): HolderBalance[] {
  return users
    .filter(({ data }) => isActive(data))
    .map(({ id, data }) => ({
      id,
      name: typeof data.name === 'string' ? data.name : undefined,
      dracmas: typeof data.dracmas === 'number' ? data.dracmas : 0,
    }));
}
