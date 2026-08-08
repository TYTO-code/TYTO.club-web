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