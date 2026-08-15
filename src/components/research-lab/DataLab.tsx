import { useRef, useState } from 'react';
import { Upload, Database } from 'lucide-react';
import { parseCsv, parseJsonDataset, profileDataset, linearRegression, movingAverage, type ParsedDataset, type DatasetProfile } from '../../utils/researchLabData';
import { saveDataset } from '../../hooks/useResearchLab';
import { findToolById } from '../../data/researchLabTools';
import { SectionCard, StatTile, ToolHeader, EmptyState, buttonPrimaryClass, buttonGhostClass, inputClass, labelClass, formatNumber } from './ResearchLabUI';

export default function DataLab() {
  const tool = findToolById('data-analyzer')!;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dataset, setDataset] = useState<ParsedDataset | null>(null);
  const [datasetName, setDatasetName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<DatasetProfile | null>(null);

  const handleFile = (file: File) => {
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result ?? '');
        const parsed = file.name.endsWith('.json') ? parseJsonDataset(text) : parseCsv(text);
        setDataset(parsed);
        setDatasetName(file.name);
        setProfile(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Não foi possível ler o arquivo.');
      }
    };
    reader.readAsText(file);
  };

  const handleAnalyze = () => {
    if (!dataset) return;
    setProfile(profileDataset(dataset));
  };

  const handleSave = () => {
    if (!dataset) return;
    saveDataset(datasetName || 'Dataset sem nome', dataset.columns, dataset.rows);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
      <SectionCard icon={Database} title="Data Analysis Lab" description="Envie um CSV ou JSON e receba um perfil automático do dataset">
        <ToolHeader toolId={tool.id} name="" description="" />
        <input ref={fileInputRef} type="file" accept=".csv,.json" className="hidden" onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <button onClick={() => fileInputRef.current?.click()} className={buttonGhostClass}><Upload className="w-3.5 h-3.5" /> Enviar CSV/JSON</button>
          {dataset && (
            <>
              <button onClick={handleAnalyze} className={buttonPrimaryClass}>Analisar Automaticamente</button>
              <button onClick={handleSave} className={buttonGhostClass}>Salvar no Laboratório</button>
              <span className="text-xs text-slate-400">{datasetName} · {dataset.rows.length} linhas × {dataset.columns.length} colunas</span>
            </>
          )}
        </div>
        {error && <p className="text-xs text-rose-400 mb-3">{error}</p>}
        {!dataset && !error && <EmptyState message="Nenhum dataset carregado ainda." />}

        {profile && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatTile label="Linhas" value={String(profile.rowCount)} />
              <StatTile label="Colunas" value={String(profile.columnCount)} />
              <StatTile label="Duplicadas" value={String(profile.duplicateRowCount)} tone={profile.duplicateRowCount > 0 ? 'amber' : 'emerald'} />
              <StatTile label="Correlações calculadas" value={String(profile.correlations.length)} />
            </div>

            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-black/30 text-slate-400">
                    <th className="px-3 py-2 text-left">Coluna</th><th className="px-3 py-2">Tipo</th><th className="px-3 py-2">Ausentes</th><th className="px-3 py-2">Únicos</th>
                    <th className="px-3 py-2">Média</th><th className="px-3 py-2">Desvio</th><th className="px-3 py-2">Min</th><th className="px-3 py-2">Max</th><th className="px-3 py-2">Outliers</th>
                  </tr>
                </thead>
                <tbody>
                  {profile.columns.map((col) => (
                    <tr key={col.name} className="border-t border-white/5 text-slate-200">
                      <td className="px-3 py-1.5 font-bold">{col.name}</td>
                      <td className="px-3 py-1.5 text-center font-mono text-violet-300">{col.type}</td>
                      <td className="px-3 py-1.5 text-center font-mono">{col.missingCount}</td>
                      <td className="px-3 py-1.5 text-center font-mono">{col.uniqueCount}</td>
                      <td className="px-3 py-1.5 text-center font-mono">{col.mean !== undefined ? formatNumber(col.mean) : '—'}</td>
                      <td className="px-3 py-1.5 text-center font-mono">{col.stdDev !== undefined ? formatNumber(col.stdDev) : '—'}</td>
                      <td className="px-3 py-1.5 text-center font-mono">{col.min !== undefined ? formatNumber(col.min) : '—'}</td>
                      <td className="px-3 py-1.5 text-center font-mono">{col.max !== undefined ? formatNumber(col.max) : '—'}</td>
                      <td className="px-3 py-1.5 text-center font-mono">{col.outlierCount ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {profile.correlations.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Correlações (Pearson)</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {profile.correlations.map((c, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg bg-black/20 border border-white/5 px-3 py-2 text-xs">
                      <span className="text-slate-300">{c.a} × {c.b}</span>
                      <span className={`font-mono font-bold ${Math.abs(c.r) > 0.6 ? 'text-emerald-400' : Math.abs(c.r) > 0.3 ? 'text-amber-400' : 'text-slate-500'}`}>{formatNumber(c.r)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </SectionCard>

      {dataset && profile && <RegressionAndSeries dataset={dataset} numericColumns={profile.columns.filter((c) => c.type === 'number').map((c) => c.name)} />}
    </div>
  );
}

function RegressionAndSeries({ dataset, numericColumns }: { dataset: ParsedDataset; numericColumns: string[] }) {
  const [xCol, setXCol] = useState(numericColumns[0] ?? '');
  const [yCol, setYCol] = useState(numericColumns[1] ?? numericColumns[0] ?? '');
  const [windowSize, setWindowSize] = useState(3);

  if (numericColumns.length < 1) return null;

  const xValues = dataset.rows.map((row) => Number(row[xCol])).filter((v) => !Number.isNaN(v));
  const yValues = dataset.rows.map((row) => Number(row[yCol])).filter((v) => !Number.isNaN(v));
  const canRegress = xCol && yCol && xValues.length > 1 && yValues.length > 1 && xValues.length === yValues.length;
  const regression = canRegress ? linearRegression(xValues, yValues) : null;
  const smoothed = yValues.length > 0 ? movingAverage(yValues, windowSize) : [];

  return (
    <SectionCard title="Regressão e Série Temporal" description="Ajuste linear simples e média móvel sobre colunas numéricas">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <div><label className={labelClass}>Coluna X</label><select value={xCol} onChange={(e) => setXCol(e.target.value)} className={inputClass}>{numericColumns.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
        <div><label className={labelClass}>Coluna Y</label><select value={yCol} onChange={(e) => setYCol(e.target.value)} className={inputClass}>{numericColumns.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
        <div><label className={labelClass}>Janela da média móvel</label><input type="number" min={1} value={windowSize} onChange={(e) => setWindowSize(Number(e.target.value))} className={inputClass} /></div>
      </div>

      {regression && (
        <div className="grid grid-cols-3 gap-3 mb-4">
          <StatTile label="Coeficiente angular" value={formatNumber(regression.slope)} />
          <StatTile label="Intercepto" value={formatNumber(regression.intercept)} />
          <StatTile label="R²" value={formatNumber(regression.r2)} tone={regression.r2 > 0.7 ? 'emerald' : 'amber'} />
        </div>
      )}

      {smoothed.length > 0 && (
        <p className="text-xs text-slate-400">
          Média móvel de "{yCol}" (últimos {Math.min(10, smoothed.length)} pontos): {smoothed.slice(-10).map((v) => formatNumber(v)).join(', ')}
        </p>
      )}
    </SectionCard>
  );
}
