export type MonetaryAlertSeverity = 'critical' | 'warning' | 'info';

export interface MonetaryAlert {
  id: string;
  severity: MonetaryAlertSeverity;
  title: string;
  message: string;
}

/**
 * Emissão Excessiva (v1): projeta, a partir do ritmo de aprovações recentes
 * de Mint Nacional, em quantos dias o headroom restante se esgotaria se o
 * ritmo atual continuasse. `projectionThresholdDays` é o piso considerado
 * arriscado — placeholder documentado, ajustável aqui.
 */
export function detectExcessiveEmission(params: {
  approvedAmountsInWindow: number[];
  windowDays: number;
  headroom: number;
  projectionThresholdDays?: number;
}): MonetaryAlert | null {
  const { approvedAmountsInWindow, windowDays, headroom } = params;
  const projectionThresholdDays = params.projectionThresholdDays ?? 60;

  if (windowDays <= 0 || approvedAmountsInWindow.length === 0) return null;

  const totalApproved = approvedAmountsInWindow.reduce((sum, v) => sum + v, 0);
  const ratePerDay = totalApproved / windowDays;
  if (ratePerDay <= 0) return null;

  const daysToExhaustion = headroom / ratePerDay;
  if (daysToExhaustion >= projectionThresholdDays) return null;

  return {
    id: 'excessive-emission',
    severity: daysToExhaustion <= projectionThresholdDays / 2 ? 'critical' : 'warning',
    title: 'Ritmo de emissão ameaça o teto global',
    message: `No ritmo dos últimos ${windowDays} dias (${ratePerDay.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} Ð/dia), o headroom restante se esgota em ~${Math.round(daysToExhaustion)} dias.`,
  };
}

/**
 * Déficit de Liquidez (v1): saldo circulante médio por membro ativo abaixo
 * de um piso — sinal de que a circulação pode estar baixa demais pro
 * Marketplace funcionar. `minPerMemberThreshold` é placeholder documentado.
 */
export function detectLiquidityDeficit(params: {
  circulating: number;
  activeMemberCount: number;
  minPerMemberThreshold?: number;
}): MonetaryAlert | null {
  const { circulating, activeMemberCount } = params;
  const minPerMemberThreshold = params.minPerMemberThreshold ?? 50;

  if (activeMemberCount <= 0) return null;

  const avgPerMember = circulating / activeMemberCount;
  if (avgPerMember >= minPerMemberThreshold) return null;

  return {
    id: 'liquidity-deficit',
    severity: avgPerMember <= minPerMemberThreshold / 2 ? 'critical' : 'warning',
    title: 'Déficit de liquidez em circulação',
    message: `Circulação média de ${avgPerMember.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} Ð por membro ativo, abaixo do piso de referência de ${minPerMemberThreshold} Ð — risco de travar o Marketplace.`,
  };
}
