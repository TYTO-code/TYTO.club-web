export interface PolisOperationalRole {
  uid: string;
  name: string;
  role: string;
  nominatedAt: string;
}

export interface Polis {
  id: string;
  name: string;
  countryCode: string;
  tribunoUid?: string | null;
  createdAt?: unknown;
  /** Responsáveis operacionais locais nomeados pelo Tribuno — poder exclusivo (`docs/ADMINISTRACAO_POLIS.md` Art. 2º §2º-§3º). */
  operationalRoles?: PolisOperationalRole[];
}
