/**
 * Status de ratificação da escala de Tier de Projeto pelo Dominatium (`docs/EMPRESAS.md` Art. 9º
 * §3º) — os limiares em si (`src/utils/companyTier.ts`) não mudam com a ratificação; isto só
 * registra se o plenário já aprovou a proposta v1 como oficial. Documento singleton
 * `platform_config/company_tier`, gravado automaticamente quando um caso com
 * `topic: 'tier_ratification'` é aprovado (`dominatiumCaseService.ts`).
 */
export interface CompanyTierConfig {
  ratified: boolean;
  ratifiedAt?: unknown;
  ratifiedByCaseId?: string;
}
