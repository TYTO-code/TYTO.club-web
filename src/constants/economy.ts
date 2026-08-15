export const MONTHLY_FEE = 100;
export const CHARGE_DAY = 8;

/**
 * "Teto de XP global" por missão — nenhum valor institucional foi definido
 * em nenhum documento da Carta até agora; este é um placeholder defensável
 * (evita que uma única missão vaulte alguém vários patamares de patente) até
 * o Dominatium fixar um valor oficial (Art. II: "fixa as políticas globais
 * de XP"). Ajustável aqui sem mexer em nenhuma regra do Firestore.
 */
export const MAX_MISSION_REWARD_XP = 50_000;

/**
 * Taxa de operação do Marketplace, cobrada pela CMT sobre cada checkout —
 * nenhum valor institucional foi definido em nenhum documento da Carta até
 * agora, então começa em 0 (nenhuma taxa cobrada), mas já exibida como linha
 * separada no checkout (`CheckoutModal.tsx`) pra transparência, pronta pro
 * dia em que o Dominatium fixar um valor oficial. Ajustável aqui.
 */
export const MARKETPLACE_FEE_PERCENT = 0;

/**
 * Simulador de Crédito Nacional (Pote como credor exclusivo) — todos os
 * valores abaixo são placeholders defensáveis, nenhum fixado pela Carta
 * ainda; ajustáveis aqui sem mexer em `firestore.rules` ou nos serviços.
 */

/** Crédito de Proteção sempre cobre exatamente a taxa mensal — isento de juros, por pedido explícito. */
export const PROTECTION_CREDIT_AMOUNT = MONTHLY_FEE;
export const PROTECTION_CREDIT_INTEREST_RATE_PERCENT = 0;
export const PROTECTION_CREDIT_TERM_DAYS = 30;

/** Base do limite de crédito de Financiamento de Projeto, antes de ponderar por IPT/XP (ver `utils/loanEngine.ts`). */
export const PROJECT_LOAN_BASE_LIMIT = 5_000;
export const PROJECT_LOAN_INTEREST_RATE_PERCENT = 5;
export const PROJECT_LOAN_MAX_TERM_MONTHS = 6;

/** Condição especial de Conselheiro (Eixo 2): metade dos juros, 50% a mais de limite. */
export const PROJECT_LOAN_CONSELHEIRO_INTEREST_DISCOUNT = 0.5;
export const PROJECT_LOAN_CONSELHEIRO_LIMIT_BONUS = 0.5;