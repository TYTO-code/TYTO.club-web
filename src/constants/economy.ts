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