import { useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { safeEvaluate, evaluateExpression } from '../../utils/mathExpressionEngine';
import {
  solveLinear, solveQuadratic, solveLinearSystem, polynomialRoots,
  numericDerivative, numericIntegral, numericLimit, taylorSeries,
  matrixAdd, matrixMultiply, matrixTranspose, matrixDeterminant, matrixInverse, eigen2x2, eigenvalues3x3Real,
  vectorAdd, vectorSub, dotProduct, crossProduct, vectorNorm, vectorAngle, vectorProjection,
  descriptiveStats, normalPdf, normalCdf, confidenceInterval,
} from '../../utils/researchLabMath';
import { findToolById } from '../../data/researchLabTools';
import { ResultPanel, ToolHeader, SectionCard, inputClass, labelClass, formatNumber } from './ResearchLabUI';

const SUB_TABS = [
  { id: 'calculator', label: 'Calculadora' },
  { id: 'equations', label: 'Equações' },
  { id: 'calculus', label: 'Cálculo' },
  { id: 'matrices', label: 'Álgebra Linear' },
  { id: 'vectors', label: 'Vetores' },
  { id: 'statistics', label: 'Estatística' },
  { id: 'grapher', label: 'Gráfico' },
] as const;

type SubTab = (typeof SUB_TABS)[number]['id'];

interface MathLabProps {
  initialSubTab?: string | null;
}

export default function MathLab({ initialSubTab }: MathLabProps) {
  const [tab, setTab] = useState<SubTab>((initialSubTab as SubTab) || 'calculator');

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap gap-2">
        {SUB_TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border transition-colors ${
              tab === t.id ? 'bg-violet-500/15 border-violet-500/40 text-violet-300' : 'border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'calculator' && <CalculatorTool />}
      {tab === 'equations' && <EquationsTool />}
      {tab === 'calculus' && <CalculusTool />}
      {tab === 'matrices' && <MatricesTool />}
      {tab === 'vectors' && <VectorsTool />}
      {tab === 'statistics' && <StatisticsTool />}
      {tab === 'grapher' && <GrapherTool />}
    </div>
  );
}

function CalculatorTool() {
  const tool = findToolById('math-calculator')!;
  const [expr, setExpr] = useState('sqrt(16) + log(100) - sin(pi/2)');
  const { value, error } = safeEvaluate(expr);

  const [complexA, setComplexA] = useState({ re: 3, im: 2 });
  const [complexB, setComplexB] = useState({ re: 1, im: -4 });
  const sum = { re: complexA.re + complexB.re, im: complexA.im + complexB.im };
  const product = { re: complexA.re * complexB.re - complexA.im * complexB.im, im: complexA.re * complexB.im + complexA.im * complexB.re };
  const modulusA = Math.sqrt(complexA.re ** 2 + complexA.im ** 2);

  return (
    <div className="space-y-6">
      <SectionCard title={tool.name} description={tool.description}>
        <ToolHeader toolId={tool.id} name="" description="" />
        <div className="space-y-3">
          <label className={labelClass}>Expressão (use x se quiser, funções: sin cos tan sqrt log ln exp abs, constantes: pi e)</label>
          <input value={expr} onChange={(e) => setExpr(e.target.value)} className={`${inputClass} font-mono`} placeholder="Ex.: 2^10 + sqrt(81)" />
          {error ? (
            <p className="text-xs text-rose-400">{error}</p>
          ) : value !== null ? (
            <ResultPanel
              formula={expr}
              results={[{ label: 'Resultado', value: formatNumber(value) }]}
              save={{ toolId: tool.id, toolName: tool.name, type: 'calculation', title: `Cálculo: ${expr}`, payload: { expr, value } }}
            />
          ) : null}
        </div>
      </SectionCard>

      <SectionCard title="Números Complexos" description="Soma, produto e módulo de a+bi e c+di">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          <div><label className={labelClass}>Re(a)</label><input type="number" value={complexA.re} onChange={(e) => setComplexA({ ...complexA, re: Number(e.target.value) })} className={inputClass} /></div>
          <div><label className={labelClass}>Im(a)</label><input type="number" value={complexA.im} onChange={(e) => setComplexA({ ...complexA, im: Number(e.target.value) })} className={inputClass} /></div>
          <div><label className={labelClass}>Re(b)</label><input type="number" value={complexB.re} onChange={(e) => setComplexB({ ...complexB, re: Number(e.target.value) })} className={inputClass} /></div>
          <div><label className={labelClass}>Im(b)</label><input type="number" value={complexB.im} onChange={(e) => setComplexB({ ...complexB, im: Number(e.target.value) })} className={inputClass} /></div>
        </div>
        <ResultPanel
          results={[
            { label: 'a + b', value: `${formatNumber(sum.re)} ${sum.im >= 0 ? '+' : '-'} ${formatNumber(Math.abs(sum.im))}i` },
            { label: 'a × b', value: `${formatNumber(product.re)} ${product.im >= 0 ? '+' : '-'} ${formatNumber(Math.abs(product.im))}i` },
            { label: '|a|', value: formatNumber(modulusA) },
          ]}
        />
      </SectionCard>
    </div>
  );
}

function EquationsTool() {
  const tool = findToolById('math-eq-linear')!;
  const [mode, setMode] = useState<'linear' | 'quadratic' | 'system' | 'poly'>('linear');
  const [linear, setLinear] = useState({ a: 2, b: 3, c: 11 });
  const [quad, setQuad] = useState({ a: 1, b: -3, c: 2 });
  const [systemSize, setSystemSize] = useState<2 | 3>(2);
  const [system, setSystem] = useState<number[][]>([[2, 1, 5], [1, -1, 1]]);
  const [polyCoeffs, setPolyCoeffs] = useState('1, -6, 11, -6');

  const linearResult = solveLinear(linear.a, linear.b, linear.c);
  let quadResult: ReturnType<typeof solveQuadratic> | null = null;
  let quadError: string | null = null;
  try { quadResult = solveQuadratic(quad.a, quad.b, quad.c); } catch (e) { quadError = e instanceof Error ? e.message : 'Erro'; }

  let systemResult: number[] | null = null;
  let systemError: string | null = null;
  try { systemResult = solveLinearSystem(system.slice(0, systemSize).map((row) => row.slice(0, systemSize + 1))); } catch (e) { systemError = e instanceof Error ? e.message : 'Erro'; }

  const parsedCoeffs = polyCoeffs.split(',').map((v) => Number(v.trim())).filter((v) => !Number.isNaN(v));
  const roots = parsedCoeffs.length >= 2 ? polynomialRoots(parsedCoeffs) : [];

  return (
    <SectionCard title="Equações" description="Lineares, quadráticas, sistemas e raízes de polinômios">
      <ToolHeader toolId={tool.id} name="" description="" />
      <div className="flex flex-wrap gap-2 mb-5">
        {(['linear', 'quadratic', 'system', 'poly'] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)} className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase border ${mode === m ? 'bg-violet-500/15 border-violet-500/40 text-violet-300' : 'border-white/10 text-slate-400'}`}>
            {m === 'linear' ? 'Linear' : m === 'quadratic' ? 'Quadrática' : m === 'system' ? 'Sistema' : 'Polinômio'}
          </button>
        ))}
      </div>

      {mode === 'linear' && (
        <div className="space-y-3">
          <p className="text-xs text-slate-400">Resolve ax + b = c</p>
          <div className="grid grid-cols-3 gap-3">
            <div><label className={labelClass}>a</label><input type="number" value={linear.a} onChange={(e) => setLinear({ ...linear, a: Number(e.target.value) })} className={inputClass} /></div>
            <div><label className={labelClass}>b</label><input type="number" value={linear.b} onChange={(e) => setLinear({ ...linear, b: Number(e.target.value) })} className={inputClass} /></div>
            <div><label className={labelClass}>c</label><input type="number" value={linear.c} onChange={(e) => setLinear({ ...linear, c: Number(e.target.value) })} className={inputClass} /></div>
          </div>
          {linearResult ? (
            <ResultPanel formula="x = (c - b) / a" results={[{ label: 'x', value: formatNumber(linearResult.x) }]} />
          ) : <p className="text-xs text-rose-400">"a" não pode ser zero.</p>}
        </div>
      )}

      {mode === 'quadratic' && (
        <div className="space-y-3">
          <p className="text-xs text-slate-400">Resolve ax² + bx + c = 0</p>
          <div className="grid grid-cols-3 gap-3">
            <div><label className={labelClass}>a</label><input type="number" value={quad.a} onChange={(e) => setQuad({ ...quad, a: Number(e.target.value) })} className={inputClass} /></div>
            <div><label className={labelClass}>b</label><input type="number" value={quad.b} onChange={(e) => setQuad({ ...quad, b: Number(e.target.value) })} className={inputClass} /></div>
            <div><label className={labelClass}>c</label><input type="number" value={quad.c} onChange={(e) => setQuad({ ...quad, c: Number(e.target.value) })} className={inputClass} /></div>
          </div>
          {quadError ? <p className="text-xs text-rose-400">{quadError}</p> : quadResult && (
            <ResultPanel
              formula="Δ = b² - 4ac ; x = (-b ± √Δ) / 2a"
              results={[
                { label: 'Δ (delta)', value: formatNumber(quadResult.delta) },
                { label: 'x₁', value: quadResult.roots[0].im === 0 ? formatNumber(quadResult.roots[0].re) : `${formatNumber(quadResult.roots[0].re)} + ${formatNumber(quadResult.roots[0].im)}i` },
                { label: 'x₂', value: quadResult.roots[1].im === 0 ? formatNumber(quadResult.roots[1].re) : `${formatNumber(quadResult.roots[1].re)} - ${formatNumber(Math.abs(quadResult.roots[1].im))}i` },
              ]}
            />
          )}
        </div>
      )}

      {mode === 'system' && (
        <div className="space-y-3">
          <div className="flex gap-2">
            {[2, 3].map((size) => (
              <button key={size} onClick={() => setSystemSize(size as 2 | 3)} className={`px-3 py-1 rounded text-[11px] border ${systemSize === size ? 'border-violet-500/40 text-violet-300' : 'border-white/10 text-slate-400'}`}>{size}×{size}</button>
            ))}
          </div>
          <p className="text-xs text-slate-500">Cada linha: coeficientes + termo independente</p>
          <div className="space-y-2">
            {Array.from({ length: systemSize }).map((_, i) => (
              <div key={i} className="flex gap-2">
                {Array.from({ length: systemSize + 1 }).map((__, j) => (
                  <input
                    key={j}
                    type="number"
                    value={system[i]?.[j] ?? 0}
                    onChange={(e) => {
                      const next = system.map((row) => [...row]);
                      while (next.length < systemSize) next.push(Array(systemSize + 1).fill(0));
                      next[i][j] = Number(e.target.value);
                      setSystem(next);
                    }}
                    className={`${inputClass} text-center`}
                  />
                ))}
              </div>
            ))}
          </div>
          {systemError ? <p className="text-xs text-rose-400">{systemError}</p> : systemResult && (
            <ResultPanel results={systemResult.map((val, i) => ({ label: `x${i + 1}`, value: formatNumber(val) }))} />
          )}
        </div>
      )}

      {mode === 'poly' && (
        <div className="space-y-3">
          <label className={labelClass}>Coeficientes (maior pro menor grau, separados por vírgula)</label>
          <input value={polyCoeffs} onChange={(e) => setPolyCoeffs(e.target.value)} className={`${inputClass} font-mono`} />
          <ResultPanel
            formula={`Polinômio de grau ${Math.max(0, parsedCoeffs.length - 1)}`}
            results={roots.length > 0 ? roots.map((r, i) => ({ label: `Raiz ${i + 1}`, value: formatNumber(r) })) : [{ label: 'Raízes reais', value: 'Nenhuma encontrada no intervalo de busca' }]}
          />
        </div>
      )}
    </SectionCard>
  );
}

function CalculusTool() {
  const tool = findToolById('math-derivative')!;
  const [mode, setMode] = useState<'derivative' | 'integral' | 'limit' | 'taylor'>('derivative');
  const [expr, setExpr] = useState('x^2 * sin(x)');
  const [x0, setX0] = useState(1);
  const [a, setA] = useState(0);
  const [b, setB] = useState(3.14159);
  const [order, setOrder] = useState(4);

  let output: { formula: string; results: { label: string; value: string }[] } | null = null;
  let error: string | null = null;

  try {
    if (mode === 'derivative') {
      const d = numericDerivative(expr, x0);
      output = { formula: "f'(x) ≈ [f(x+h) - f(x-h)] / 2h", results: [{ label: `f'(${x0})`, value: formatNumber(d) }] };
    } else if (mode === 'integral') {
      const integral = numericIntegral(expr, a, b);
      output = { formula: '∫ f(x)dx via Regra de Simpson', results: [{ label: `∫ de ${a} até ${b}`, value: formatNumber(integral) }] };
    } else if (mode === 'limit') {
      const limit = numericLimit(expr, a);
      output = {
        formula: `lim(x→${a}) f(x)`,
        results: [
          { label: 'Aproximação pela esquerda', value: formatNumber(limit.leftValue) },
          { label: 'Aproximação pela direita', value: formatNumber(limit.rightValue) },
          { label: 'Limite', value: limit.value !== null ? formatNumber(limit.value) : 'Não converge (ou é descontínuo)' },
        ],
      };
    } else {
      const coeffs = taylorSeries(expr, x0, order);
      output = {
        formula: `f(x) ≈ Σ f⁽ⁿ⁾(${x0})/n! · (x-${x0})ⁿ`,
        results: coeffs.map((c, n) => ({ label: `a${n}`, value: formatNumber(c) })),
      };
    }
  } catch (e) {
    error = e instanceof Error ? e.message : 'Erro ao calcular.';
  }

  return (
    <SectionCard title="Cálculo" description="Derivadas, integrais, limites e séries de Taylor: todos numéricos">
      <ToolHeader toolId={tool.id} name="" description="" />
      <div className="flex flex-wrap gap-2 mb-5">
        {(['derivative', 'integral', 'limit', 'taylor'] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)} className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase border ${mode === m ? 'bg-violet-500/15 border-violet-500/40 text-violet-300' : 'border-white/10 text-slate-400'}`}>
            {m === 'derivative' ? 'Derivada' : m === 'integral' ? 'Integral' : m === 'limit' ? 'Limite' : 'Taylor'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        <div className="sm:col-span-2">
          <label className={labelClass}>f(x) =</label>
          <input value={expr} onChange={(e) => setExpr(e.target.value)} className={`${inputClass} font-mono`} />
        </div>
        {mode === 'derivative' && <div><label className={labelClass}>Ponto x₀</label><input type="number" value={x0} onChange={(e) => setX0(Number(e.target.value))} className={inputClass} /></div>}
        {mode === 'integral' && (
          <>
            <div><label className={labelClass}>Limite inferior (a)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className={inputClass} /></div>
            <div><label className={labelClass}>Limite superior (b)</label><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className={inputClass} /></div>
          </>
        )}
        {mode === 'limit' && <div><label className={labelClass}>x →</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className={inputClass} /></div>}
        {mode === 'taylor' && (
          <>
            <div><label className={labelClass}>Centro x₀</label><input type="number" value={x0} onChange={(e) => setX0(Number(e.target.value))} className={inputClass} /></div>
            <div><label className={labelClass}>Ordem (máx. 8)</label><input type="number" min={0} max={8} value={order} onChange={(e) => setOrder(Number(e.target.value))} className={inputClass} /></div>
          </>
        )}
      </div>

      {error ? <p className="text-xs text-rose-400">{error}</p> : output && (
        <ResultPanel formula={output.formula} results={output.results} save={{ toolId: tool.id, toolName: tool.name, type: 'calculation', title: `${mode} de ${expr}`, payload: { expr, mode, output } }} />
      )}
    </SectionCard>
  );
}

function parseMatrixInput(text: string): number[][] {
  return text.trim().split('\n').map((row) => row.trim().split(/[\s,]+/).map(Number));
}

function matrixToText(m: number[][]): string {
  return m.map((row) => row.map((v) => formatNumber(v)).join('  ')).join('\n');
}

function MatricesTool() {
  const tool = findToolById('math-matrix-ops')!;
  const [matrixAText, setMatrixAText] = useState('1, 2\n3, 4');
  const [matrixBText, setMatrixBText] = useState('5, 6\n7, 8');
  const [operation, setOperation] = useState<'add' | 'multiply' | 'transpose' | 'determinant' | 'inverse' | 'eigen'>('multiply');

  let output: { formula: string; text: string } | null = null;
  let error: string | null = null;

  try {
    const a = parseMatrixInput(matrixAText);
    const b = parseMatrixInput(matrixBText);
    if (operation === 'add') output = { formula: 'A + B', text: matrixToText(matrixAdd(a, b)) };
    else if (operation === 'multiply') output = { formula: 'A × B', text: matrixToText(matrixMultiply(a, b)) };
    else if (operation === 'transpose') output = { formula: 'Aᵀ', text: matrixToText(matrixTranspose(a)) };
    else if (operation === 'determinant') output = { formula: 'det(A)', text: formatNumber(matrixDeterminant(a)) };
    else if (operation === 'inverse') output = { formula: 'A⁻¹', text: matrixToText(matrixInverse(a)) };
    else {
      if (a.length === 2) {
        const { eigenvalues, eigenvectors } = eigen2x2(a);
        output = {
          formula: 'det(A - λI) = 0',
          text: eigenvalues.map((ev, i) => `λ${i + 1} = ${ev.im === 0 ? formatNumber(ev.re) : `${formatNumber(ev.re)} ± ${formatNumber(Math.abs(ev.im))}i`}   v${i + 1} ≈ [${eigenvectors[i].map((x) => formatNumber(x)).join(', ')}]`).join('\n'),
        };
      } else {
        const roots = eigenvalues3x3Real(a);
        output = { formula: 'Raízes reais de det(A - λI) = 0', text: roots.length ? roots.map((r, i) => `λ${i + 1} = ${formatNumber(r)}`).join('\n') : 'Sem raízes reais encontradas' };
      }
    }
  } catch (e) {
    error = e instanceof Error ? e.message : 'Erro na operação.';
  }

  return (
    <SectionCard title="Álgebra Linear" description="Matrizes: soma, produto, transposta, determinante, inversa e autovalores">
      <ToolHeader toolId={tool.id} name="" description="" />
      <div className="flex flex-wrap gap-2 mb-4">
        {(['add', 'multiply', 'transpose', 'determinant', 'inverse', 'eigen'] as const).map((op) => (
          <button key={op} onClick={() => setOperation(op)} className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase border ${operation === op ? 'bg-violet-500/15 border-violet-500/40 text-violet-300' : 'border-white/10 text-slate-400'}`}>
            {{ add: 'Soma', multiply: 'Produto', transpose: 'Transposta', determinant: 'Determinante', inverse: 'Inversa', eigen: 'Autovalores' }[op]}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        <div>
          <label className={labelClass}>Matriz A (linhas separadas por quebra de linha, colunas por vírgula/espaço)</label>
          <textarea value={matrixAText} onChange={(e) => setMatrixAText(e.target.value)} className={`${inputClass} font-mono min-h-[90px]`} />
        </div>
        {operation === 'add' || operation === 'multiply' ? (
          <div>
            <label className={labelClass}>Matriz B</label>
            <textarea value={matrixBText} onChange={(e) => setMatrixBText(e.target.value)} className={`${inputClass} font-mono min-h-[90px]`} />
          </div>
        ) : null}
      </div>
      {error ? <p className="text-xs text-rose-400">{error}</p> : output && (
        <div className="rounded-xl border border-violet-500/20 bg-violet-950/20 p-4 space-y-2">
          <p className="text-[11px] font-mono text-violet-300">{output.formula}</p>
          <pre className="text-sm font-mono text-white whitespace-pre-wrap">{output.text}</pre>
        </div>
      )}
    </SectionCard>
  );
}

function parseVectorInput(text: string): number[] {
  return text.trim().split(/[\s,]+/).map(Number);
}

function VectorsTool() {
  const tool = findToolById('math-vectors')!;
  const [vecAText, setVecAText] = useState('1, 2, 3');
  const [vecBText, setVecBText] = useState('4, -5, 6');

  let error: string | null = null;
  let results: { label: string; value: string }[] = [];

  try {
    const a = parseVectorInput(vecAText);
    const b = parseVectorInput(vecBText);
    results = [
      { label: 'a + b', value: `[${vectorAdd(a, b).map((v) => formatNumber(v)).join(', ')}]` },
      { label: 'a - b', value: `[${vectorSub(a, b).map((v) => formatNumber(v)).join(', ')}]` },
      { label: 'a · b (escalar)', value: formatNumber(dotProduct(a, b)) },
      { label: '|a|', value: formatNumber(vectorNorm(a)) },
      { label: '|b|', value: formatNumber(vectorNorm(b)) },
      { label: 'Ângulo entre a e b', value: `${formatNumber(vectorAngle(a, b))}°` },
      { label: 'proj de a sobre b', value: `[${vectorProjection(a, b).map((v) => formatNumber(v)).join(', ')}]` },
    ];
    if (a.length === 3 && b.length === 3) {
      results.splice(3, 0, { label: 'a × b (vetorial)', value: `[${crossProduct(a, b).map((v) => formatNumber(v)).join(', ')}]` });
    }
  } catch (e) {
    error = e instanceof Error ? e.message : 'Erro nos vetores.';
  }

  return (
    <SectionCard title="Vetores" description="Soma, produto escalar, produto vetorial, norma, ângulo e projeção">
      <ToolHeader toolId={tool.id} name="" description="" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        <div><label className={labelClass}>Vetor a (2D ou 3D)</label><input value={vecAText} onChange={(e) => setVecAText(e.target.value)} className={`${inputClass} font-mono`} /></div>
        <div><label className={labelClass}>Vetor b</label><input value={vecBText} onChange={(e) => setVecBText(e.target.value)} className={`${inputClass} font-mono`} /></div>
      </div>
      {error ? <p className="text-xs text-rose-400">{error}</p> : <ResultPanel results={results} />}
    </SectionCard>
  );
}

function StatisticsTool() {
  const tool = findToolById('math-stats-desc')!;
  const [valuesText, setValuesText] = useState('4, 8, 6, 5, 3, 9, 7, 7, 2, 8');
  const [distMean, setDistMean] = useState(0);
  const [distStd, setDistStd] = useState(1);
  const [distX, setDistX] = useState(1.96);
  const [sampleN, setSampleN] = useState(30);

  const values = valuesText.split(',').map((v) => Number(v.trim())).filter((v) => !Number.isNaN(v));
  let stats: ReturnType<typeof descriptiveStats> | null = null;
  let error: string | null = null;
  try { stats = descriptiveStats(values); } catch (e) { error = e instanceof Error ? e.message : 'Erro'; }

  const ci = confidenceInterval(distMean, distStd, sampleN, 0.95);

  return (
    <div className="space-y-6">
      <SectionCard title="Estatística Descritiva" description="Média, mediana, moda, variância, desvio padrão e quartis">
        <ToolHeader toolId={tool.id} name="" description="" />
        <label className={labelClass}>Valores (separados por vírgula)</label>
        <input value={valuesText} onChange={(e) => setValuesText(e.target.value)} className={`${inputClass} font-mono mb-4`} />
        {error ? <p className="text-xs text-rose-400">{error}</p> : stats && (
          <ResultPanel
            results={[
              { label: 'n', value: String(stats.count) },
              { label: 'Média', value: formatNumber(stats.mean) },
              { label: 'Mediana', value: formatNumber(stats.median) },
              { label: 'Moda', value: stats.mode.length ? stats.mode.map((m) => formatNumber(m)).join(', ') : 'Amodal' },
              { label: 'Variância', value: formatNumber(stats.variance) },
              { label: 'Desvio padrão', value: formatNumber(stats.stdDev) },
              { label: 'Q1', value: formatNumber(stats.q1) },
              { label: 'Q3', value: formatNumber(stats.q3) },
            ]}
          />
        )}
      </SectionCard>

      <SectionCard title="Distribuição Normal e Intervalo de Confiança" description="PDF, CDF e margem de erro">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          <div><label className={labelClass}>Média (μ)</label><input type="number" value={distMean} onChange={(e) => setDistMean(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Desvio padrão (σ)</label><input type="number" value={distStd} onChange={(e) => setDistStd(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>x</label><input type="number" value={distX} onChange={(e) => setDistX(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>n (amostra)</label><input type="number" value={sampleN} onChange={(e) => setSampleN(Number(e.target.value))} className={inputClass} /></div>
        </div>
        <ResultPanel
          formula="φ(x): densidade normal ; Φ(x): acumulada ; IC 95% = μ ± z·σ/√n"
          results={[
            { label: 'f(x): densidade', value: formatNumber(normalPdf(distX, distMean, distStd)) },
            { label: 'P(X ≤ x): acumulada', value: formatNumber(normalCdf(distX, distMean, distStd)) },
            { label: 'IC 95%: limite inferior', value: formatNumber(ci.lower) },
            { label: 'IC 95%: limite superior', value: formatNumber(ci.upper) },
          ]}
        />
      </SectionCard>
    </div>
  );
}

function GrapherTool() {
  const tool = findToolById('math-grapher')!;
  const [expr, setExpr] = useState('sin(x) * x');
  const [min, setMin] = useState(-10);
  const [max, setMax] = useState(10);

  const { points, error } = useMemo(() => {
    const data: { x: number; y: number }[] = [];
    let evalError: string | null = null;
    const steps = 200;
    for (let i = 0; i <= steps; i++) {
      const x = min + ((max - min) * i) / steps;
      try {
        const y = evaluateExpression(expr, { x });
        if (Number.isFinite(y)) data.push({ x: Number(x.toFixed(4)), y: Number(y.toFixed(6)) });
      } catch (e) {
        evalError = e instanceof Error ? e.message : 'Expressão inválida.';
      }
    }
    return { points: data, error: evalError };
  }, [expr, min, max]);

  return (
    <SectionCard title="Gráfico de Função" description="Plota y = f(x) interativamente">
      <ToolHeader toolId={tool.id} name="" description="" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <div className="sm:col-span-1"><label className={labelClass}>f(x) =</label><input value={expr} onChange={(e) => setExpr(e.target.value)} className={`${inputClass} font-mono`} /></div>
        <div><label className={labelClass}>x mínimo</label><input type="number" value={min} onChange={(e) => setMin(Number(e.target.value))} className={inputClass} /></div>
        <div><label className={labelClass}>x máximo</label><input type="number" value={max} onChange={(e) => setMax(Number(e.target.value))} className={inputClass} /></div>
      </div>
      {error && <p className="text-xs text-rose-400 mb-2">{error}</p>}
      <div className="h-72 rounded-xl border border-white/10 bg-black/20 p-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.3} />
            <XAxis dataKey="x" stroke="#64748b" fontSize={10} />
            <YAxis stroke="#64748b" fontSize={10} />
            <Tooltip contentStyle={{ backgroundColor: '#111113', borderColor: 'rgba(255,255,255,0.1)', fontSize: '12px' }} />
            <Line type="monotone" dataKey="y" stroke="#a855f7" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </SectionCard>
  );
}
