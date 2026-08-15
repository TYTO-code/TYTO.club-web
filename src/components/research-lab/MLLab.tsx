import { useMemo, useState } from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { confusionMatrix, classificationMetrics, regressionMetrics, kmeans2D, pca1D, type Point2D } from '../../utils/researchLabML';
import { findToolById } from '../../data/researchLabTools';
import { ToolHeader, SectionCard, ResultPanel, StatTile, inputClass, labelClass, formatNumber } from './ResearchLabUI';

const SUB_TABS = [
  { id: 'metrics', label: 'Métricas' },
  { id: 'clustering', label: 'PCA / K-means' },
  { id: 'network', label: 'Rede Neural' },
] as const;

type SubTab = (typeof SUB_TABS)[number]['id'];

const CLUSTER_COLORS = ['#a855f7', '#22d3ee', '#f472b6', '#facc15', '#34d399'];

interface MLLabProps {
  initialSubTab?: string | null;
}

export default function MLLab({ initialSubTab }: MLLabProps) {
  const [tab, setTab] = useState<SubTab>((initialSubTab as SubTab) || 'metrics');

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap gap-2">
        {SUB_TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border transition-colors ${tab === t.id ? 'bg-violet-500/15 border-violet-500/40 text-violet-300' : 'border-white/10 text-slate-400 hover:text-white'}`}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'metrics' && <MetricsTool />}
      {tab === 'clustering' && <ClusteringTool />}
      {tab === 'network' && <NetworkViewer />}
    </div>
  );
}

function parseBinaryList(text: string): number[] {
  return text.split(',').map((v) => Number(v.trim())).filter((v) => v === 0 || v === 1);
}

function parseNumberList(text: string): number[] {
  return text.split(',').map((v) => Number(v.trim())).filter((v) => !Number.isNaN(v));
}

function MetricsTool() {
  const tool = findToolById('ml-metrics')!;
  const [mode, setMode] = useState<'classification' | 'regression'>('classification');
  const [actualText, setActualText] = useState('1, 0, 1, 1, 0, 1, 0, 0, 1, 1');
  const [predictedText, setPredictedText] = useState('1, 0, 0, 1, 0, 1, 1, 0, 1, 0');
  const [actualNumText, setActualNumText] = useState('3, 5, 2.5, 7, 4');
  const [predictedNumText, setPredictedNumText] = useState('2.8, 5.2, 2.1, 6.5, 4.4');

  const actual = parseBinaryList(actualText);
  const predicted = parseBinaryList(predictedText);
  const matrix = actual.length === predicted.length && actual.length > 0 ? confusionMatrix(actual, predicted) : null;
  const classMetrics = matrix ? classificationMetrics(matrix) : null;

  const actualNums = parseNumberList(actualNumText);
  const predictedNums = parseNumberList(predictedNumText);
  const regMetrics = actualNums.length === predictedNums.length && actualNums.length > 0 ? regressionMetrics(actualNums, predictedNums) : null;

  return (
    <SectionCard title="Métricas de Machine Learning" description="Classificação (matriz de confusão, accuracy, precision, recall, F1) e regressão (MAE, MSE, RMSE, R²)">
      <ToolHeader toolId={tool.id} name="" description="" />
      <div className="flex flex-wrap gap-2 mb-4">
        {(['classification', 'regression'] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)} className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase border ${mode === m ? 'bg-violet-500/15 border-violet-500/40 text-violet-300' : 'border-white/10 text-slate-400'}`}>
            {m === 'classification' ? 'Classificação' : 'Regressão'}
          </button>
        ))}
      </div>

      {mode === 'classification' ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <div><label className={labelClass}>Valores reais (0/1)</label><input value={actualText} onChange={(e) => setActualText(e.target.value)} className={`${inputClass} font-mono`} /></div>
            <div><label className={labelClass}>Valores previstos (0/1)</label><input value={predictedText} onChange={(e) => setPredictedText(e.target.value)} className={`${inputClass} font-mono`} /></div>
          </div>
          {matrix && classMetrics && (
            <>
              <div className="grid grid-cols-4 gap-3 mb-4">
                <StatTile label="Verdadeiro Positivo" value={String(matrix.tp)} tone="emerald" />
                <StatTile label="Verdadeiro Negativo" value={String(matrix.tn)} tone="emerald" />
                <StatTile label="Falso Positivo" value={String(matrix.fp)} tone="rose" />
                <StatTile label="Falso Negativo" value={String(matrix.fn)} tone="rose" />
              </div>
              <ResultPanel
                results={[
                  { label: 'Accuracy', value: formatNumber(classMetrics.accuracy) },
                  { label: 'Precision', value: formatNumber(classMetrics.precision) },
                  { label: 'Recall', value: formatNumber(classMetrics.recall) },
                  { label: 'F1-score', value: formatNumber(classMetrics.f1) },
                ]}
              />
            </>
          )}
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <div><label className={labelClass}>Valores reais</label><input value={actualNumText} onChange={(e) => setActualNumText(e.target.value)} className={`${inputClass} font-mono`} /></div>
            <div><label className={labelClass}>Valores previstos</label><input value={predictedNumText} onChange={(e) => setPredictedNumText(e.target.value)} className={`${inputClass} font-mono`} /></div>
          </div>
          {regMetrics && (
            <ResultPanel
              results={[
                { label: 'MAE', value: formatNumber(regMetrics.mae) },
                { label: 'MSE', value: formatNumber(regMetrics.mse) },
                { label: 'RMSE', value: formatNumber(regMetrics.rmse) },
                { label: 'R²', value: formatNumber(regMetrics.r2) },
              ]}
            />
          )}
        </>
      )}
    </SectionCard>
  );
}

function parsePoints(text: string): Point2D[] {
  return text
    .trim()
    .split('\n')
    .map((line) => line.split(',').map((v) => Number(v.trim())))
    .filter(([x, y]) => !Number.isNaN(x) && !Number.isNaN(y))
    .map(([x, y]) => ({ x, y }));
}

function ClusteringTool() {
  const tool = findToolById('ml-kmeans')!;
  const [pointsText, setPointsText] = useState('1,2\n1.5,1.8\n5,8\n8,8\n1,0.6\n9,11\n8,2\n10,2\n9,3');
  const [k, setK] = useState(3);
  const [mode, setMode] = useState<'kmeans' | 'pca'>('kmeans');
  const points = useMemo(() => parsePoints(pointsText), [pointsText]);

  let kmeansResult: ReturnType<typeof kmeans2D> | null = null;
  let kmeansError: string | null = null;
  try { if (mode === 'kmeans' && points.length >= k) kmeansResult = kmeans2D(points, k); } catch (e) { kmeansError = e instanceof Error ? e.message : 'Erro'; }

  const pcaResult = mode === 'pca' && points.length > 1 ? pca1D(points) : null;

  const chartData = points.map((p, i) => ({ ...p, cluster: kmeansResult?.assignments[i] ?? 0 }));

  return (
    <SectionCard title="PCA e K-means (didáticos, 2D)" description="Agrupamento K-means e redução de dimensionalidade por PCA">
      <ToolHeader toolId={tool.id} name="" description="" />
      <div className="flex flex-wrap gap-2 mb-4">
        {(['kmeans', 'pca'] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)} className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase border ${mode === m ? 'bg-violet-500/15 border-violet-500/40 text-violet-300' : 'border-white/10 text-slate-400'}`}>
            {m === 'kmeans' ? 'K-means' : 'PCA'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <div className="sm:col-span-2">
          <label className={labelClass}>Pontos (x,y: um por linha)</label>
          <textarea value={pointsText} onChange={(e) => setPointsText(e.target.value)} className={`${inputClass} font-mono min-h-[100px]`} />
        </div>
        {mode === 'kmeans' && <div><label className={labelClass}>k (clusters)</label><input type="number" min={2} max={5} value={k} onChange={(e) => setK(Number(e.target.value))} className={inputClass} /></div>}
      </div>

      {kmeansError && <p className="text-xs text-rose-400 mb-3">{kmeansError}</p>}

      <div className="h-72 rounded-xl border border-white/10 bg-black/20 p-2 mb-4">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.3} />
            <XAxis dataKey="x" stroke="#64748b" fontSize={10} />
            <YAxis dataKey="y" stroke="#64748b" fontSize={10} />
            <Tooltip contentStyle={{ backgroundColor: '#090d1f', borderColor: 'rgba(255,255,255,0.1)' }} />
            <Scatter data={chartData}>
              {chartData.map((entry, idx) => (
                <Cell key={idx} fill={CLUSTER_COLORS[entry.cluster % CLUSTER_COLORS.length]} />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {mode === 'kmeans' && kmeansResult && (
        <ResultPanel results={kmeansResult.centroids.map((c, i) => ({ label: `Centroide ${i + 1}`, value: `(${formatNumber(c.x)}, ${formatNumber(c.y)})` }))} />
      )}

      {mode === 'pca' && pcaResult && (
        <ResultPanel
          results={[
            { label: 'Componente principal', value: `(${formatNumber(pcaResult.component.x)}, ${formatNumber(pcaResult.component.y)})` },
            { label: 'Variância explicada', value: `${formatNumber(pcaResult.explainedVarianceRatio * 100)}%` },
          ]}
        />
      )}
    </SectionCard>
  );
}

function NetworkViewer() {
  const tool = findToolById('ml-nn-viewer')!;
  const [layersText, setLayersText] = useState('4, 6, 6, 2');
  const layers = layersText.split(',').map((v) => Number(v.trim())).filter((v) => v > 0 && v <= 12);
  const width = 640;
  const height = 280;
  const layerGap = layers.length > 1 ? width / (layers.length - 1) : width;

  const positions = layers.map((count, layerIdx) =>
    Array.from({ length: count }, (_, nodeIdx) => ({
      x: layerIdx * layerGap,
      y: height / 2 + (nodeIdx - (count - 1) / 2) * Math.min(36, height / count),
    }))
  );

  return (
    <SectionCard title="Visualizador de Rede Neural" description="Desenha a arquitetura de uma rede feedforward (sem treinamento real)">
      <ToolHeader toolId={tool.id} name="" description="" />
      <label className={labelClass}>Neurônios por camada (vírgula)</label>
      <input value={layersText} onChange={(e) => setLayersText(e.target.value)} className={`${inputClass} font-mono mb-4`} />

      <div className="rounded-xl border border-white/10 bg-black/20 p-4 overflow-x-auto">
        <svg width={width} height={height} className="mx-auto">
          {positions.slice(0, -1).map((layer, layerIdx) =>
            layer.map((node, nodeIdx) =>
              positions[layerIdx + 1].map((nextNode, nextIdx) => (
                <line key={`${layerIdx}-${nodeIdx}-${nextIdx}`} x1={node.x} y1={node.y} x2={nextNode.x} y2={nextNode.y} stroke="rgba(168,85,247,0.15)" strokeWidth={1} />
              ))
            )
          )}
          {positions.map((layer, layerIdx) =>
            layer.map((node, nodeIdx) => (
              <circle key={`${layerIdx}-${nodeIdx}`} cx={node.x} cy={node.y} r={10} fill={layerIdx === 0 ? '#22d3ee' : layerIdx === positions.length - 1 ? '#f472b6' : '#a855f7'} stroke="#0a0210" strokeWidth={2} />
            ))
          )}
        </svg>
      </div>
      <p className="text-[10px] text-slate-500 mt-2">Ciano = entrada · Roxo = ocultas · Rosa = saída</p>
    </SectionCard>
  );
}
