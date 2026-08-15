import { evaluateExpression } from './mathExpressionEngine';

// --- Equações ---

export function solveLinear(a: number, b: number, c: number): { x: number } | null {
  if (a === 0) return null;
  return { x: (c - b) / a };
}

export interface QuadraticResult {
  delta: number;
  roots: { re: number; im: number }[];
}

export function solveQuadratic(a: number, b: number, c: number): QuadraticResult {
  if (a === 0) throw new Error('O coeficiente "a" não pode ser zero (não seria uma equação quadrática).');
  const delta = b * b - 4 * a * c;
  if (delta >= 0) {
    const sqrtDelta = Math.sqrt(delta);
    return { delta, roots: [{ re: (-b + sqrtDelta) / (2 * a), im: 0 }, { re: (-b - sqrtDelta) / (2 * a), im: 0 }] };
  }
  const sqrtDelta = Math.sqrt(-delta);
  return { delta, roots: [{ re: -b / (2 * a), im: sqrtDelta / (2 * a) }, { re: -b / (2 * a), im: -sqrtDelta / (2 * a) }] };
}

/** Eliminação de Gauss para sistemas NxN. `matrix` é aumentada (N linhas, N+1 colunas). */
export function solveLinearSystem(matrix: number[][]): number[] {
  const n = matrix.length;
  const m = matrix.map((row) => [...row]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(m[row][col]) > Math.abs(m[pivotRow][col])) pivotRow = row;
    }
    if (Math.abs(m[pivotRow][col]) < 1e-12) throw new Error('Sistema sem solução única (determinante nulo).');
    [m[col], m[pivotRow]] = [m[pivotRow], m[col]];

    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = m[row][col] / m[col][col];
      for (let k = col; k <= n; k++) m[row][k] -= factor * m[col][k];
    }
  }

  return m.map((row, i) => row[n] / row[i]);
}

/** Encontra raízes reais de um polinômio (coeficientes do maior pro menor grau) via Newton-Raphson multi-seed. */
export function polynomialRoots(coefficients: number[], searchRange = 50): number[] {
  const evalPoly = (x: number) => coefficients.reduce((sum, c, i) => sum + c * Math.pow(x, coefficients.length - 1 - i), 0);
  const evalDeriv = (x: number) => {
    const n = coefficients.length - 1;
    return coefficients.slice(0, n).reduce((sum, c, i) => sum + c * (n - i) * Math.pow(x, n - i - 1), 0);
  };

  const roots: number[] = [];
  for (let seed = -searchRange; seed <= searchRange; seed += 0.5) {
    let x = seed;
    let converged = false;
    for (let iter = 0; iter < 60; iter++) {
      const fx = evalPoly(x);
      const dfx = evalDeriv(x);
      if (Math.abs(dfx) < 1e-10) break;
      const next = x - fx / dfx;
      if (Math.abs(next - x) < 1e-9) { x = next; converged = true; break; }
      x = next;
    }
    if (converged && Math.abs(evalPoly(x)) < 1e-6 && !roots.some((r) => Math.abs(r - x) < 1e-4)) {
      roots.push(Math.round(x * 1e8) / 1e8);
    }
  }
  return roots.sort((a, b) => a - b);
}

// --- Cálculo numérico ---

export function numericDerivative(expression: string, x0: number, h = 1e-4): number {
  const fPlus = evaluateExpression(expression, { x: x0 + h });
  const fMinus = evaluateExpression(expression, { x: x0 - h });
  return (fPlus - fMinus) / (2 * h);
}

export function numericIntegral(expression: string, a: number, b: number, steps = 1000): number {
  const n = steps % 2 === 0 ? steps : steps + 1;
  const h = (b - a) / n;
  let sum = evaluateExpression(expression, { x: a }) + evaluateExpression(expression, { x: b });
  for (let i = 1; i < n; i++) {
    const x = a + i * h;
    sum += (i % 2 === 0 ? 2 : 4) * evaluateExpression(expression, { x });
  }
  return (h / 3) * sum;
}

export function numericLimit(expression: string, a: number): { value: number | null; leftValue: number; rightValue: number } {
  const h = 1e-5;
  const left = evaluateExpression(expression, { x: a - h });
  const right = evaluateExpression(expression, { x: a + h });
  const agrees = Math.abs(left - right) < 1e-3;
  return { value: agrees ? (left + right) / 2 : null, leftValue: left, rightValue: right };
}

function binomial(n: number, k: number): number {
  let result = 1;
  for (let i = 0; i < k; i++) result = (result * (n - i)) / (i + 1);
  return result;
}

/** Derivada de ordem n por diferença finita central (stencil clássico), com passo maior pra ordens altas: evita cancelamento catastrófico. */
function nthDerivativeCentral(expression: string, x0: number, n: number): number {
  if (n === 0) return evaluateExpression(expression, { x: x0 });
  const h = 0.05 + n * 0.01;
  let sum = 0;
  for (let k = 0; k <= n; k++) {
    const sign = k % 2 === 0 ? 1 : -1;
    const x = x0 + (n / 2 - k) * h;
    sum += sign * binomial(n, k) * evaluateExpression(expression, { x });
  }
  return sum / Math.pow(h, n);
}

/** Coeficientes a_n = f^(n)(x0)/n! da série de Taylor/Maclaurin, ordem 0..order (máximo prático: 8). */
export function taylorSeries(expression: string, x0: number, order: number): number[] {
  const cappedOrder = Math.min(order, 8);
  const coefficients: number[] = [];
  let factorial = 1;
  for (let n = 0; n <= cappedOrder; n++) {
    if (n > 1) factorial *= n;
    coefficients.push(nthDerivativeCentral(expression, x0, n) / factorial);
  }
  return coefficients;
}

// --- Matrizes ---

export function matrixAdd(a: number[][], b: number[][]): number[][] {
  return a.map((row, i) => row.map((val, j) => val + b[i][j]));
}

export function matrixMultiply(a: number[][], b: number[][]): number[][] {
  const rows = a.length;
  const cols = b[0].length;
  const inner = b.length;
  const result: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      let sum = 0;
      for (let k = 0; k < inner; k++) sum += a[i][k] * b[k][j];
      result[i][j] = sum;
    }
  }
  return result;
}

export function matrixTranspose(a: number[][]): number[][] {
  return a[0].map((_, j) => a.map((row) => row[j]));
}

export function matrixDeterminant(a: number[][]): number {
  const n = a.length;
  if (n === 1) return a[0][0];
  if (n === 2) return a[0][0] * a[1][1] - a[0][1] * a[1][0];

  let det = 0;
  for (let col = 0; col < n; col++) {
    const minor = a.slice(1).map((row) => row.filter((_, j) => j !== col));
    det += (col % 2 === 0 ? 1 : -1) * a[0][col] * matrixDeterminant(minor);
  }
  return det;
}

export function matrixInverse(a: number[][]): number[][] {
  const n = a.length;
  const augmented = a.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(augmented[row][col]) > Math.abs(augmented[pivotRow][col])) pivotRow = row;
    }
    if (Math.abs(augmented[pivotRow][col]) < 1e-12) throw new Error('Matriz singular: não possui inversa.');
    [augmented[col], augmented[pivotRow]] = [augmented[pivotRow], augmented[col]];

    const pivot = augmented[col][col];
    for (let k = 0; k < 2 * n; k++) augmented[col][k] /= pivot;

    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = augmented[row][col];
      for (let k = 0; k < 2 * n; k++) augmented[row][k] -= factor * augmented[col][k];
    }
  }

  return augmented.map((row) => row.slice(n));
}

export interface Eigen2x2Result {
  eigenvalues: { re: number; im: number }[];
  eigenvectors: number[][];
}

export function eigen2x2(a: number[][]): Eigen2x2Result {
  const [[a11, a12], [a21, a22]] = a;
  const trace = a11 + a22;
  const det = a11 * a22 - a12 * a21;
  const { roots } = solveQuadratic(1, -trace, det);

  const eigenvectors = roots.map(({ re }) => {
    if (Math.abs(a12) > 1e-9) return normalizeVec([a12, re - a11]);
    if (Math.abs(a21) > 1e-9) return normalizeVec([re - a22, a21]);
    return normalizeVec([1, 0]);
  });

  return { eigenvalues: roots, eigenvectors };
}

function normalizeVec(v: number[]): number[] {
  const norm = Math.sqrt(v.reduce((sum, x) => sum + x * x, 0)) || 1;
  return v.map((x) => x / norm);
}

/** Autovalores reais de uma matriz 3×3 via polinômio característico (traço, soma dos menores principais, determinante). */
export function eigenvalues3x3Real(a: number[][]): number[] {
  const trace = a[0][0] + a[1][1] + a[2][2];
  const det = matrixDeterminant(a);
  const minorSum =
    (a[0][0] * a[1][1] - a[0][1] * a[1][0]) +
    (a[0][0] * a[2][2] - a[0][2] * a[2][0]) +
    (a[1][1] * a[2][2] - a[1][2] * a[2][1]);
  // λ³ - trace·λ² + minorSum·λ - det = 0
  return polynomialRoots([1, -trace, minorSum, -det]);
}

// --- Vetores ---

export function vectorAdd(a: number[], b: number[]): number[] {
  return a.map((val, i) => val + b[i]);
}

export function vectorSub(a: number[], b: number[]): number[] {
  return a.map((val, i) => val - b[i]);
}

export function dotProduct(a: number[], b: number[]): number {
  return a.reduce((sum, val, i) => sum + val * b[i], 0);
}

export function crossProduct(a: number[], b: number[]): number[] {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

export function vectorNorm(a: number[]): number {
  return Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
}

export function vectorAngle(a: number[], b: number[]): number {
  const cos = dotProduct(a, b) / (vectorNorm(a) * vectorNorm(b));
  return (Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI;
}

export function vectorProjection(a: number[], b: number[]): number[] {
  const scalar = dotProduct(a, b) / dotProduct(b, b);
  return b.map((val) => val * scalar);
}

// --- Estatística ---

export interface DescriptiveStats {
  count: number;
  mean: number;
  median: number;
  mode: number[];
  variance: number;
  stdDev: number;
  q1: number;
  q3: number;
  min: number;
  max: number;
}

function percentile(sorted: number[], p: number): number {
  const idx = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(idx);
  const upper = Math.ceil(idx);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (idx - lower);
}

export function descriptiveStats(values: number[]): DescriptiveStats {
  if (values.length === 0) throw new Error('Informe ao menos um valor.');
  const sorted = [...values].sort((a, b) => a - b);
  const count = values.length;
  const mean = values.reduce((sum, v) => sum + v, 0) / count;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / count;

  const frequency = new Map<number, number>();
  values.forEach((v) => frequency.set(v, (frequency.get(v) ?? 0) + 1));
  const maxFreq = Math.max(...frequency.values());
  const mode = maxFreq > 1 ? Array.from(frequency.entries()).filter(([, f]) => f === maxFreq).map(([v]) => v) : [];

  return {
    count,
    mean,
    median: percentile(sorted, 50),
    mode,
    variance,
    stdDev: Math.sqrt(variance),
    q1: percentile(sorted, 25),
    q3: percentile(sorted, 75),
    min: sorted[0],
    max: sorted[sorted.length - 1],
  };
}

/** Aproximação de Abramowitz-Stegun para a função erro: usada na CDF normal. */
function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741, a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
  const t = 1 / (1 + p * ax);
  const y = 1 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-ax * ax);
  return sign * y;
}

export function normalPdf(x: number, mean: number, stdDev: number): number {
  return (1 / (stdDev * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * ((x - mean) / stdDev) ** 2);
}

export function normalCdf(x: number, mean: number, stdDev: number): number {
  return 0.5 * (1 + erf((x - mean) / (stdDev * Math.SQRT2)));
}

export function confidenceInterval(mean: number, stdDev: number, n: number, confidenceLevel = 0.95): { lower: number; upper: number; z: number } {
  const zTable: Record<string, number> = { '0.90': 1.645, '0.95': 1.96, '0.99': 2.576 };
  const z = zTable[confidenceLevel.toFixed(2)] ?? 1.96;
  const marginOfError = z * (stdDev / Math.sqrt(n));
  return { lower: mean - marginOfError, upper: mean + marginOfError, z };
}
