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
  /** Por que a Pólis ficou sem Tribuno (gravado pela TYTO.club-API na destituição, não-renovação ou renúncia). */
  tribunoVacancy?: {
    reason: 'destituicao' | 'nao_renovacao' | 'renuncia';
    previousTribunoUid: string;
    removalId?: string;
    resignationId?: string;
    at?: unknown;
  };
  /** Cidade da Pólis e posição exata no mapa (graus), escolhidas pelo Conselheiro. Sem elas, o mapa usa o
   * centro do país (provisório) e a lista marca "sem localização exata". */
  cityName?: string;
  lat?: number;
  lng?: number;
  createdAt?: unknown;
  /** Responsáveis operacionais locais nomeados pelo Tribuno — poder exclusivo (`docs/ADMINISTRACAO_POLIS.md` Art. 2º §2º-§3º). */
  operationalRoles?: PolisOperationalRole[];
}
