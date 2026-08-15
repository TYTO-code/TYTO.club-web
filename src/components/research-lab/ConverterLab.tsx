import { useState } from 'react';
import { RefreshCw, ArrowRightLeft } from 'lucide-react';
import { CONVERTER_CATEGORIES, convertUnit } from '../../utils/researchLabConverters';
import { findToolById } from '../../data/researchLabTools';
import { ToolHeader, SectionCard, inputClass, labelClass, formatNumber } from './ResearchLabUI';

export default function ConverterLab() {
  const tool = findToolById('conv-length')!;
  const [categoryId, setCategoryId] = useState(CONVERTER_CATEGORIES[0].id);
  const category = CONVERTER_CATEGORIES.find((c) => c.id === categoryId)!;
  const [fromUnit, setFromUnit] = useState(category.units[0].id);
  const [toUnit, setToUnit] = useState(category.units[1]?.id ?? category.units[0].id);
  const [value, setValue] = useState(1);

  const handleCategoryChange = (id: string) => {
    const nextCategory = CONVERTER_CATEGORIES.find((c) => c.id === id)!;
    setCategoryId(id);
    setFromUnit(nextCategory.units[0].id);
    setToUnit(nextCategory.units[1]?.id ?? nextCategory.units[0].id);
  };

  let result: number | null = null;
  let error: string | null = null;
  try { result = convertUnit(categoryId, fromUnit, toUnit, value); } catch (e) { error = e instanceof Error ? e.message : 'Erro na conversão.'; }

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
      <SectionCard icon={RefreshCw} title="Scientific Converter" description="Comprimento, massa, área, volume, temperatura, pressão, energia, potência, força, velocidade e frequência">
        <ToolHeader toolId={tool.id} name="" description="" />
        <div className="flex flex-wrap gap-2 mb-5">
          {CONVERTER_CATEGORIES.map((c) => (
            <button key={c.id} onClick={() => handleCategoryChange(c.id)} className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase border transition-colors ${categoryId === c.id ? 'bg-violet-500/15 border-violet-500/40 text-violet-300' : 'border-white/10 text-slate-400 hover:text-white'}`}>
              {c.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-end mb-4">
          <div>
            <label className={labelClass}>Valor</label>
            <input type="number" value={value} onChange={(e) => setValue(Number(e.target.value))} className={inputClass} />
            <select value={fromUnit} onChange={(e) => setFromUnit(e.target.value)} className={`${inputClass} mt-2`}>
              {category.units.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
            </select>
          </div>

          <button
            onClick={() => { setFromUnit(toUnit); setToUnit(fromUnit); }}
            className="p-3 rounded-lg border border-white/10 text-violet-300 hover:bg-violet-500/10 transition-colors self-center"
            title="Inverter"
          >
            <ArrowRightLeft className="w-4 h-4" />
          </button>

          <div>
            <label className={labelClass}>Resultado</label>
            <input readOnly value={error ? '—' : result !== null ? formatNumber(result) : ''} className={`${inputClass} font-bold text-violet-300`} />
            <select value={toUnit} onChange={(e) => setToUnit(e.target.value)} className={`${inputClass} mt-2`}>
              {category.units.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
            </select>
          </div>
        </div>

        {error && <p className="text-xs text-rose-400">{error}</p>}

        <div className="rounded-xl border border-violet-500/20 bg-violet-950/20 p-4 mt-4">
          <p className="text-sm text-white">
            {value} {category.units.find((u) => u.id === fromUnit)?.label} = <span className="font-black text-violet-300">{result !== null ? formatNumber(result) : '—'}</span> {category.units.find((u) => u.id === toUnit)?.label}
          </p>
        </div>
      </SectionCard>
    </div>
  );
}
