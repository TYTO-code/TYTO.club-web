import { useMemo, useRef, useState } from 'react';
import { LineChart, Line, ScatterChart, Scatter, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Download } from 'lucide-react';
import { useResearchLab } from '../../hooks/useResearchLab';
import { profileDataset, pearsonCorrelation } from '../../utils/researchLabData';
import { findToolById } from '../../data/researchLabTools';
import { ToolHeader, SectionCard, ComingSoon, buttonGhostClass, inputClass, labelClass } from './ResearchLabUI';

const CHART_TYPES = ['line', 'scatter', 'bar', 'histogram', 'heatmap'] as const;
type ChartType = (typeof CHART_TYPES)[number];

function parsePairs(text: string): { x: number; y: number }[] {
  return text
    .trim()
    .split('\n')
    .map((line) => line.split(',').map((v) => Number(v.trim())))
    .filter(([x, y]) => !Number.isNaN(x) && !Number.isNaN(y))
    .map(([x, y]) => ({ x, y }));
}

export default function PlotterLab() {
  const tool = findToolById('plot-line')!;
  const [chartType, setChartType] = useState<ChartType>('line');
  const [dataText, setDataText] = useState('1,2\n2,4\n3,5\n4,8\n5,9\n6,13');
  const [title, setTitle] = useState('Meu Gráfico');
  const [xLabel, setXLabel] = useState('x');
  const [yLabel, setYLabel] = useState('y');
  const chartRef = useRef<HTMLDivElement>(null);
  const data = useResearchLab();

  const points = useMemo(() => parsePairs(dataText), [dataText]);
  const histogramBins = useMemo(() => {
    const values = points.map((p) => p.y);
    if (values.length === 0) return [];
    const min = Math.min(...values), max = Math.max(...values);
    const binCount = Math.min(10, Math.max(4, Math.round(Math.sqrt(values.length))));
    const binSize = (max - min) / binCount || 1;
    const bins = Array.from({ length: binCount }, (_, i) => ({ range: `${(min + i * binSize).toFixed(1)}`, count: 0 }));
    values.forEach((v) => {
      const idx = Math.min(binCount - 1, Math.floor((v - min) / binSize));
      bins[idx].count += 1;
    });
    return bins;
  }, [points]);

  const lastDataset = data.datasets[0];
  const correlationMatrix = useMemo(() => {
    if (!lastDataset) return null;
    const profile = profileDataset(lastDataset);
    const numericCols = profile.columns.filter((c) => c.type === 'number').map((c) => c.name);
    return {
      columns: numericCols,
      matrix: numericCols.map((a) =>
        numericCols.map((b) => {
          const xs = lastDataset.rows.map((r) => Number(r[a])).filter((v) => !Number.isNaN(v));
          const ys = lastDataset.rows.map((r) => Number(r[b])).filter((v) => !Number.isNaN(v));
          return pearsonCorrelation(xs, ys);
        })
      ),
    };
  }, [lastDataset]);

  const handleExportSvg = () => {
    const svg = chartRef.current?.querySelector('svg');
    if (!svg) return;
    const serializer = new XMLSerializer();
    const svgBlob = new Blob([serializer.serializeToString(svg)], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(svgBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title || 'grafico'}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
      <SectionCard title="Scientific Plotter" description="Linha, dispersão, barras, histograma e heatmap de correlação">
        <ToolHeader toolId={tool.id} name="" description="" />
        <div className="flex flex-wrap gap-2 mb-4">
          {CHART_TYPES.map((type) => (
            <button key={type} onClick={() => setChartType(type)} className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase border ${chartType === type ? 'bg-violet-500/15 border-violet-500/40 text-violet-300' : 'border-white/10 text-slate-400'}`}>
              {{ line: 'Linha', scatter: 'Dispersão', bar: 'Barras', histogram: 'Histograma', heatmap: 'Heatmap' }[type]}
            </button>
          ))}
        </div>

        {chartType !== 'heatmap' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-4">
              <div className="sm:col-span-1"><label className={labelClass}>Título</label><input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Rótulo eixo X</label><input value={xLabel} onChange={(e) => setXLabel(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Rótulo eixo Y</label><input value={yLabel} onChange={(e) => setYLabel(e.target.value)} className={inputClass} /></div>
              <div className="flex items-end"><button onClick={handleExportSvg} className={buttonGhostClass}><Download className="w-3.5 h-3.5" /> Exportar SVG</button></div>
            </div>
            <label className={labelClass}>Dados (uma linha "x,y" por ponto)</label>
            <textarea value={dataText} onChange={(e) => setDataText(e.target.value)} className={`${inputClass} font-mono min-h-[100px] mb-4`} />

            <div ref={chartRef} className="h-80 rounded-xl border border-white/10 bg-black/20 p-3">
              <p className="text-xs font-bold text-slate-300 mb-2">{title}</p>
              <ResponsiveContainer width="100%" height="90%">
                {chartType === 'line' ? (
                  <LineChart data={points}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.3} />
                    <XAxis dataKey="x" stroke="#64748b" fontSize={10} label={{ value: xLabel, position: 'insideBottom', offset: -5, fill: '#64748b', fontSize: 10 }} />
                    <YAxis stroke="#64748b" fontSize={10} label={{ value: yLabel, angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 10 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#111113', borderColor: 'rgba(255,255,255,0.1)' }} />
                    <Legend />
                    <Line type="monotone" dataKey="y" name={yLabel} stroke="#a855f7" strokeWidth={2} />
                  </LineChart>
                ) : chartType === 'scatter' ? (
                  <ScatterChart>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.3} />
                    <XAxis dataKey="x" stroke="#64748b" fontSize={10} name={xLabel} />
                    <YAxis dataKey="y" stroke="#64748b" fontSize={10} name={yLabel} />
                    <Tooltip contentStyle={{ backgroundColor: '#111113', borderColor: 'rgba(255,255,255,0.1)' }} cursor={{ strokeDasharray: '3 3' }} />
                    <Scatter data={points} fill="#a855f7" />
                  </ScatterChart>
                ) : chartType === 'bar' ? (
                  <BarChart data={points}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.3} />
                    <XAxis dataKey="x" stroke="#64748b" fontSize={10} />
                    <YAxis stroke="#64748b" fontSize={10} />
                    <Tooltip contentStyle={{ backgroundColor: '#111113', borderColor: 'rgba(255,255,255,0.1)' }} />
                    <Bar dataKey="y" name={yLabel} fill="#a855f7" radius={[4, 4, 0, 0]} />
                  </BarChart>
                ) : (
                  <BarChart data={histogramBins}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.3} />
                    <XAxis dataKey="range" stroke="#64748b" fontSize={10} />
                    <YAxis stroke="#64748b" fontSize={10} />
                    <Tooltip contentStyle={{ backgroundColor: '#111113', borderColor: 'rgba(255,255,255,0.1)' }} />
                    <Bar dataKey="count" name="Frequência" fill="#a855f7" radius={[4, 4, 0, 0]} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
            <p className="text-[10px] text-slate-500 mt-2">Exportação disponível em SVG. PNG/PDF e gráficos 3D/paramétricos ficam para uma próxima versão.</p>
          </>
        )}

        {chartType === 'heatmap' && (
          correlationMatrix && correlationMatrix.columns.length > 1 ? (
            <div className="overflow-x-auto">
              <table className="border-collapse">
                <thead>
                  <tr>
                    <th className="p-2" />
                    {correlationMatrix.columns.map((c) => <th key={c} className="p-2 text-[10px] text-slate-400 font-mono">{c}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {correlationMatrix.matrix.map((row, i) => (
                    <tr key={i}>
                      <td className="p-2 text-[10px] text-slate-400 font-mono">{correlationMatrix.columns[i]}</td>
                      {row.map((r, j) => (
                        <td key={j} className="p-2">
                          <div
                            className="w-14 h-10 rounded flex items-center justify-center text-[10px] font-mono font-bold text-white"
                            style={{ backgroundColor: `rgba(168, 85, 247, ${Math.abs(r)})` }}
                          >
                            {r.toFixed(2)}
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-[10px] text-slate-500 mt-2">Baseado no dataset mais recente salvo em Meu Laboratório ({lastDataset?.name}).</p>
            </div>
          ) : (
            <ComingSoon name="Envie e salve um dataset no Data Analysis Lab (com 2+ colunas numéricas) para ver o heatmap de correlação aqui." />
          )
        )}
      </SectionCard>
    </div>
  );
}
