import { CLAN_TIERS, getEffectiveTier } from '../constants/tiers';
import {
  PROJECT_LOAN_BASE_LIMIT,
  PROJECT_LOAN_CONSELHEIRO_INTEREST_DISCOUNT,
  PROJECT_LOAN_CONSELHEIRO_LIMIT_BONUS,
  PROJECT_LOAN_INTEREST_RATE_PERCENT,
} from '../constants/economy';

/** Eixo 1 (XP): posição do tier atual na escada — 0 (Neófito) a 1 (Omni). */
export function xpTierFactor(xp: number, storedTierLabel?: string): number {
  // Patente efetiva: quem já alcançou um patamar não perde crédito por mudança na escala.
  const tier = getEffectiveTier(xp, storedTierLabel);
  return (tier.level - 1) / (CLAN_TIERS.length - 1);
}

/** Eixo 3 (IPT): normalizado 0-1. */
export function iptFactor(iptScore: number): number {
  if (!Number.isFinite(iptScore)) return 0;
  return Math.min(100, Math.max(0, iptScore)) / 100;
}

/**
 * Limite de crédito de Financiamento de Projeto (v1 — proposta, não fórmula
 * ratificada pela Carta). Pesos 0.6 IPT / 0.4 XP: o desempenho técnico do
 * projeto pesa mais que a confiança pessoal do proponente, porque é o
 * projeto que precisa gerar valor pra pagar o empréstimo (Eixo 3).
 * Conselheiro recebe bônus de limite (Eixo 2). Sempre capado no saldo
 * disponível do Pote — nunca promete mais do que o país tem.
 */
export function calculateProjectLoanLimit(params: {
  iptScore: number;
  proponentXp: number;
  proponentTier?: string;
  isConselheiro: boolean;
  potAvailable: number;
}): number {
  const base =
    PROJECT_LOAN_BASE_LIMIT * (0.6 * iptFactor(params.iptScore) + 0.4 * xpTierFactor(params.proponentXp, params.proponentTier));
  const withBonus = params.isConselheiro ? base * (1 + PROJECT_LOAN_CONSELHEIRO_LIMIT_BONUS) : base;
  return Math.max(0, Math.round(Math.min(withBonus, params.potAvailable)));
}

/** Eixo 2: Conselheiro paga metade da taxa de juros de Financiamento de Projeto. */
export function projectLoanInterestRate(isConselheiro: boolean): number {
  return isConselheiro
    ? PROJECT_LOAN_INTEREST_RATE_PERCENT * PROJECT_LOAN_CONSELHEIRO_INTEREST_DISCOUNT
    : PROJECT_LOAN_INTEREST_RATE_PERCENT;
}

export interface LoanTotals {
  principal: number;
  interestRatePercent: number;
  interestAmount: number;
  totalDue: number;
}

export function calculateLoanTotals(principal: number, interestRatePercent: number): LoanTotals {
  const interestAmount = Math.round(principal * (interestRatePercent / 100));
  return { principal, interestRatePercent, interestAmount, totalDue: principal + interestAmount };
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function addMonths(date: Date, months: number): Date {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

export interface InstallmentPreviewRow {
  installmentNumber: number;
  amount: number;
  approxDate: Date;
}

/**
 * Prévia visual de "como ficaria" um plano mensal — só decisão-suporte pro
 * Modo Investidor. O empréstimo de fato continua sendo principal+juros com
 * UMA única Data Acordada (ver docs/CREDITO_NACIONAL.md "Limitações") —
 * rastrear N parcelas de verdade multiplicaria por N a necessidade de um
 * clique de admin pra liquidar cada uma.
 */
export function simulateInstallmentPreview(totalDue: number, termMonths: number, from: Date = new Date()): InstallmentPreviewRow[] {
  const months = Math.max(1, Math.round(termMonths));
  const base = Math.floor(totalDue / months);
  const remainder = totalDue - base * months;

  return Array.from({ length: months }, (_, index) => ({
    installmentNumber: index + 1,
    amount: index === months - 1 ? base + remainder : base,
    approxDate: addMonths(from, index + 1),
  }));
}
