import type { CalcOutput } from './researchLabPhysics';

// --- Civil ---

export function stressStrain(force: number, area: number, deltaLength: number, originalLength: number, elasticModulus: number): CalcOutput {
  const stress = force / area;
  const strain = deltaLength / originalLength;
  const computedModulus = strain !== 0 ? stress / strain : 0;
  return {
    formula: 'σ = F/A ; ε = ΔL/L₀ ; E = σ/ε',
    results: [
      { label: 'Tensão normal', value: stress, unit: 'Pa' },
      { label: 'Deformação', value: strain, unit: '' },
      { label: 'Módulo de elasticidade informado', value: elasticModulus, unit: 'Pa' },
      { label: 'Módulo de elasticidade calculado', value: computedModulus, unit: 'Pa' },
    ],
  };
}

export function beamBending(load: number, length: number, sectionModulus: number): CalcOutput {
  const maxMoment = (load * length) / 4;
  const bendingStress = sectionModulus > 0 ? maxMoment / sectionModulus : 0;
  return {
    formula: 'Mmáx = P·L/4 (carga central) ; σ = M/W',
    results: [
      { label: 'Momento fletor máximo', value: maxMoment, unit: 'N·m' },
      { label: 'Tensão de flexão', value: bendingStress, unit: 'Pa' },
    ],
  };
}

export function eulerBuckling(elasticModulus: number, momentOfInertia: number, length: number, kFactor = 1): CalcOutput {
  const criticalLoad = (Math.PI * Math.PI * elasticModulus * momentOfInertia) / Math.pow(kFactor * length, 2);
  return { formula: 'Pcr = π²EI/(KL)²', results: [{ label: 'Carga crítica de flambagem', value: criticalLoad, unit: 'N' }] };
}

export function concreteMix(volumeM3: number, cementRatio = 1, sandRatio = 2, gravelRatio = 3): CalcOutput {
  const totalParts = cementRatio + sandRatio + gravelRatio;
  const cementVolume = (volumeM3 * cementRatio) / totalParts;
  const cementBags = (cementVolume * 1400) / 50; // ~1400kg/m³, sacos de 50kg
  return {
    formula: 'Traço 1:{sand}:{gravel}: estimativa volumétrica simplificada',
    results: [
      { label: 'Volume de cimento', value: cementVolume, unit: 'm³' },
      { label: 'Volume de areia', value: (volumeM3 * sandRatio) / totalParts, unit: 'm³' },
      { label: 'Volume de brita', value: (volumeM3 * gravelRatio) / totalParts, unit: 'm³' },
      { label: 'Sacos de cimento (50kg, estimativa)', value: cementBags, unit: 'sacos' },
    ],
  };
}

export function gutMatrix(gravity: number, urgency: number, tendency: number): CalcOutput {
  const score = gravity * urgency * tendency;
  return { formula: 'GUT = Gravidade × Urgência × Tendência', results: [{ label: 'Pontuação GUT', value: score, unit: '' }] };
}

// --- Elétrica ---

export function transformerRatio(primaryTurns: number, secondaryTurns: number, primaryVoltage: number): CalcOutput {
  const ratio = secondaryTurns / primaryTurns;
  const secondaryVoltage = primaryVoltage * ratio;
  return {
    formula: 'a = N₂/N₁ ; V₂ = a·V₁',
    results: [
      { label: 'Relação de espiras', value: ratio, unit: '' },
      { label: 'Tensão no secundário', value: secondaryVoltage, unit: 'V' },
    ],
  };
}

export function rcCutoffFrequency(resistance: number, capacitance: number): CalcOutput {
  const cutoff = 1 / (2 * Math.PI * resistance * capacitance);
  return { formula: 'fc = 1/(2πRC)', results: [{ label: 'Frequência de corte', value: cutoff, unit: 'Hz' }] };
}

// --- Mecânica ---

export function torquePower(torque: number, rpm: number): CalcOutput {
  const angularVelocity = (2 * Math.PI * rpm) / 60;
  const power = torque * angularVelocity;
  return { formula: 'P = τ·ω ; ω = 2πN/60', results: [{ label: 'Potência', value: power, unit: 'W' }] };
}

export function gearRatio(drivingTeeth: number, drivenTeeth: number, inputTorque: number, inputRpm: number): CalcOutput {
  const ratio = drivenTeeth / drivingTeeth;
  return {
    formula: 'i = Z₂/Z₁ ; τ₂ = τ₁·i ; N₂ = N₁/i',
    results: [
      { label: 'Relação de transmissão', value: ratio, unit: '' },
      { label: 'Torque de saída', value: inputTorque * ratio, unit: 'N·m' },
      { label: 'Rotação de saída', value: inputRpm / ratio, unit: 'RPM' },
    ],
  };
}

export function fluidFlow(velocity: number, area: number, density: number, diameter: number, viscosity: number): CalcOutput {
  const flowRate = velocity * area;
  const reynolds = (density * velocity * diameter) / viscosity;
  return {
    formula: 'Q = v·A ; Re = ρvD/μ',
    results: [
      { label: 'Vazão volumétrica', value: flowRate, unit: 'm³/s' },
      { label: 'Número de Reynolds', value: reynolds, unit: '' },
    ],
  };
}

// --- Computação ---

export function convertBase(value: string, fromBase: number, toBase: number): string {
  const decimal = parseInt(value, fromBase);
  if (Number.isNaN(decimal)) throw new Error(`"${value}" não é um número válido na base ${fromBase}.`);
  return decimal.toString(toBase).toUpperCase();
}

/**
 * Parser booleano próprio (sem `eval`/`Function`, mesma cautela do
 * `mathExpressionEngine.ts`). Aceita AND/OR/NOT/XOR (ou &&/||/!/^),
 * parênteses e nomes de variável substituídos por 0/1.
 */
function tokenizeBoolean(expr: string): string[] {
  return expr
    .replace(/\(/g, ' ( ')
    .replace(/\)/g, ' ) ')
    .replace(/&&/g, ' AND ')
    .replace(/\|\|/g, ' OR ')
    .replace(/!/g, ' NOT ')
    .replace(/\^/g, ' XOR ')
    .split(/\s+/)
    .filter(Boolean);
}

class BooleanParser {
  private tokens: string[];
  private pos = 0;

  constructor(tokens: string[]) {
    this.tokens = tokens;
  }

  parse(): boolean {
    const result = this.parseOr();
    if (this.pos < this.tokens.length) throw new Error(`Token inesperado: "${this.tokens[this.pos]}"`);
    return result;
  }

  private parseOr(): boolean {
    let value = this.parseXor();
    while (this.tokens[this.pos]?.toUpperCase() === 'OR') {
      this.pos++;
      value = value || this.parseXor();
    }
    return value;
  }

  private parseXor(): boolean {
    let value = this.parseAnd();
    while (this.tokens[this.pos]?.toUpperCase() === 'XOR') {
      this.pos++;
      value = value !== this.parseAnd();
    }
    return value;
  }

  private parseAnd(): boolean {
    let value = this.parseNot();
    while (this.tokens[this.pos]?.toUpperCase() === 'AND') {
      this.pos++;
      value = value && this.parseNot();
    }
    return value;
  }

  private parseNot(): boolean {
    if (this.tokens[this.pos]?.toUpperCase() === 'NOT') {
      this.pos++;
      return !this.parseNot();
    }
    return this.parseAtom();
  }

  private parseAtom(): boolean {
    const token = this.tokens[this.pos];
    if (!token) throw new Error('Expressão booleana incompleta.');

    if (token === '(') {
      this.pos++;
      const value = this.parseOr();
      if (this.tokens[this.pos] !== ')') throw new Error('Parêntese não fechado.');
      this.pos++;
      return value;
    }

    this.pos++;
    if (token === '0' || token.toUpperCase() === 'FALSE') return false;
    if (token === '1' || token.toUpperCase() === 'TRUE') return true;
    throw new Error(`Variável não substituída: "${token}"`);
  }
}

export function evaluateBoolean(expression: string, vars: Record<string, boolean>): boolean {
  let expr = expression;
  Object.entries(vars)
    .sort((a, b) => b[0].length - a[0].length)
    .forEach(([name, value]) => {
      expr = expr.replace(new RegExp(`\\b${name}\\b`, 'gi'), value ? '1' : '0');
    });
  return new BooleanParser(tokenizeBoolean(expr)).parse();
}

export function truthTable(varNames: string[], expression: string): { inputs: boolean[]; output: boolean }[] {
  const rows: { inputs: boolean[]; output: boolean }[] = [];
  const combinations = Math.pow(2, varNames.length);
  for (let i = 0; i < combinations; i++) {
    const inputs = varNames.map((_, idx) => Boolean((i >> (varNames.length - 1 - idx)) & 1));
    const vars = Object.fromEntries(varNames.map((name, idx) => [name, inputs[idx]]));
    rows.push({ inputs, output: evaluateBoolean(expression, vars) });
  }
  return rows;
}

export interface ComplexityRow {
  n: number;
  logN: number;
  n2: number;
  n3: number;
  twoPowN: number;
}

export function complexityTable(sizes: number[]): ComplexityRow[] {
  return sizes.map((n) => ({
    n,
    logN: Math.log2(n),
    n2: n * n,
    n3: n * n * n,
    twoPowN: n <= 30 ? Math.pow(2, n) : Infinity,
  }));
}
