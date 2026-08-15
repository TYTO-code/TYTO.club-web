import { useState } from 'react';
import {
  stressStrain, beamBending, eulerBuckling, concreteMix, gutMatrix,
  transformerRatio, rcCutoffFrequency, torquePower, gearRatio, fluidFlow,
  convertBase, truthTable, complexityTable,
} from '../../utils/researchLabEngineering';
import { resistorsSeries, resistorsParallel } from '../../utils/researchLabPhysics';
import { findToolById } from '../../data/researchLabTools';
import { ResultPanel, ToolHeader, SectionCard, inputClass, labelClass, formatNumber } from './ResearchLabUI';

const SUB_TABS = [
  { id: 'civil', label: 'Civil' },
  { id: 'electrical', label: 'Elétrica' },
  { id: 'mechanical', label: 'Mecânica' },
  { id: 'computer', label: 'Computação' },
] as const;

type SubTab = (typeof SUB_TABS)[number]['id'];

function Pills({ options, value, onChange, labels }: { options: readonly string[]; value: string; onChange: (v: string) => void; labels: Record<string, string> }) {
  return (
    <div className="flex flex-wrap gap-2 mb-5">
      {options.map((opt) => (
        <button key={opt} onClick={() => onChange(opt)} className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase border transition-colors ${value === opt ? 'bg-violet-500/15 border-violet-500/40 text-violet-300' : 'border-white/10 text-slate-400 hover:text-white'}`}>
          {labels[opt]}
        </button>
      ))}
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      <input type="number" value={value} onChange={(e) => onChange(Number(e.target.value))} className={inputClass} />
    </div>
  );
}

interface EngineeringLabProps {
  initialSubTab?: string | null;
}

export default function EngineeringLab({ initialSubTab }: EngineeringLabProps) {
  const [tab, setTab] = useState<SubTab>((initialSubTab as SubTab) || 'civil');

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap gap-2">
        {SUB_TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border transition-colors ${tab === t.id ? 'bg-violet-500/15 border-violet-500/40 text-violet-300' : 'border-white/10 text-slate-400 hover:text-white'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'civil' && <CivilTool />}
      {tab === 'electrical' && <ElectricalTool />}
      {tab === 'mechanical' && <MechanicalTool />}
      {tab === 'computer' && <ComputerTool />}
    </div>
  );
}

const CIVIL_MODES = ['stress', 'beam', 'buckling', 'concrete', 'gut'] as const;
const CIVIL_LABELS: Record<string, string> = { stress: 'Tensão/Deformação', beam: 'Vigas/Flexão', buckling: 'Flambagem', concrete: 'Dosagem de Concreto', gut: 'Matriz GUT' };

function CivilTool() {
  const tool = findToolById('eng-civil-stress')!;
  const [mode, setMode] = useState<(typeof CIVIL_MODES)[number]>('stress');
  const [force, setForce] = useState(50000);
  const [area, setArea] = useState(0.01);
  const [deltaLength, setDeltaLength] = useState(0.002);
  const [originalLength, setOriginalLength] = useState(2);
  const [elasticModulus, setElasticModulus] = useState(2e11);
  const [load, setLoad] = useState(10000);
  const [length, setLength] = useState(4);
  const [sectionModulus, setSectionModulus] = useState(0.0005);
  const [momentOfInertia, setMomentOfInertia] = useState(8e-6);
  const [kFactor, setKFactor] = useState(1);
  const [volume, setVolume] = useState(1);
  const [gravity, setGravity] = useState(4);
  const [urgency, setUrgency] = useState(3);
  const [tendency, setTendency] = useState(5);

  const output =
    mode === 'stress' ? stressStrain(force, area, deltaLength, originalLength, elasticModulus) :
    mode === 'beam' ? beamBending(load, length, sectionModulus) :
    mode === 'buckling' ? eulerBuckling(elasticModulus, momentOfInertia, length, kFactor) :
    mode === 'concrete' ? concreteMix(volume) :
    gutMatrix(gravity, urgency, tendency);

  return (
    <SectionCard title="Engenharia Civil" description="Tensão, vigas, flambagem, dosagem de concreto e Matriz GUT">
      <ToolHeader toolId={tool.id} name="" description="" />
      <Pills options={CIVIL_MODES} value={mode} onChange={(v) => setMode(v as typeof mode)} labels={CIVIL_LABELS} />

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
        {mode === 'stress' && <><Field label="Força (N)" value={force} onChange={setForce} /><Field label="Área (m²)" value={area} onChange={setArea} /><Field label="ΔL (m)" value={deltaLength} onChange={setDeltaLength} /><Field label="L₀ (m)" value={originalLength} onChange={setOriginalLength} /><Field label="E: módulo (Pa)" value={elasticModulus} onChange={setElasticModulus} /></>}
        {mode === 'beam' && <><Field label="Carga (N)" value={load} onChange={setLoad} /><Field label="Vão (m)" value={length} onChange={setLength} /><Field label="Módulo de seção (m³)" value={sectionModulus} onChange={setSectionModulus} /></>}
        {mode === 'buckling' && <><Field label="E: módulo (Pa)" value={elasticModulus} onChange={setElasticModulus} /><Field label="I: inércia (m⁴)" value={momentOfInertia} onChange={setMomentOfInertia} /><Field label="Comprimento (m)" value={length} onChange={setLength} /><Field label="K (fator de fixação)" value={kFactor} onChange={setKFactor} /></>}
        {mode === 'concrete' && <Field label="Volume de concreto (m³)" value={volume} onChange={setVolume} />}
        {mode === 'gut' && <><Field label="Gravidade (1-5)" value={gravity} onChange={setGravity} /><Field label="Urgência (1-5)" value={urgency} onChange={setUrgency} /><Field label="Tendência (1-5)" value={tendency} onChange={setTendency} /></>}
      </div>

      <ResultPanel formula={output.formula} results={output.results.map((r) => ({ ...r, value: formatNumber(r.value) }))} />
    </SectionCard>
  );
}

function ElectricalTool() {
  const tool = findToolById('eng-elec-circuits')!;
  const [mode, setMode] = useState<'series' | 'parallel' | 'transformer' | 'filter'>('series');
  const [resistorsText, setResistorsText] = useState('100, 220, 330');
  const [primaryTurns, setPrimaryTurns] = useState(500);
  const [secondaryTurns, setSecondaryTurns] = useState(100);
  const [primaryVoltage, setPrimaryVoltage] = useState(220);
  const [resistance, setResistance] = useState(1000);
  const [capacitance, setCapacitance] = useState(1e-6);

  const resistorValues = resistorsText.split(',').map((v) => Number(v.trim())).filter((v) => !Number.isNaN(v) && v > 0);

  return (
    <SectionCard title="Engenharia Elétrica" description="Circuitos série/paralelo, transformadores e filtros RC">
      <ToolHeader toolId={tool.id} name="" description="" />
      <Pills options={['series', 'parallel', 'transformer', 'filter']} value={mode} onChange={(v) => setMode(v as typeof mode)} labels={{ series: 'Série', parallel: 'Paralelo', transformer: 'Transformador', filter: 'Filtro RC' }} />

      {(mode === 'series' || mode === 'parallel') && (
        <>
          <label className={labelClass}>Resistores (Ω, vírgula)</label>
          <input value={resistorsText} onChange={(e) => setResistorsText(e.target.value)} className={`${inputClass} font-mono mb-4`} />
          {resistorValues.length > 0 && (
            <ResultPanel {...(mode === 'series' ? resistorsSeries(resistorValues) : resistorsParallel(resistorValues))} results={(mode === 'series' ? resistorsSeries(resistorValues) : resistorsParallel(resistorValues)).results.map((r) => ({ ...r, value: formatNumber(r.value) }))} />
          )}
        </>
      )}

      {mode === 'transformer' && (
        <>
          <div className="grid grid-cols-3 gap-3 mb-4">
            <Field label="Espiras primário (N₁)" value={primaryTurns} onChange={setPrimaryTurns} />
            <Field label="Espiras secundário (N₂)" value={secondaryTurns} onChange={setSecondaryTurns} />
            <Field label="Tensão primário (V)" value={primaryVoltage} onChange={setPrimaryVoltage} />
          </div>
          <ResultPanel {...transformerRatio(primaryTurns, secondaryTurns, primaryVoltage)} results={transformerRatio(primaryTurns, secondaryTurns, primaryVoltage).results.map((r) => ({ ...r, value: formatNumber(r.value) }))} />
        </>
      )}

      {mode === 'filter' && (
        <>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <Field label="Resistência (Ω)" value={resistance} onChange={setResistance} />
            <Field label="Capacitância (F)" value={capacitance} onChange={setCapacitance} />
          </div>
          <ResultPanel {...rcCutoffFrequency(resistance, capacitance)} results={rcCutoffFrequency(resistance, capacitance).results.map((r) => ({ ...r, value: formatNumber(r.value) }))} />
        </>
      )}
    </SectionCard>
  );
}

function MechanicalTool() {
  const tool = findToolById('eng-mech-torque')!;
  const [mode, setMode] = useState<'torque' | 'gears' | 'fluids'>('torque');
  const [torque, setTorque] = useState(50);
  const [rpm, setRpm] = useState(1200);
  const [drivingTeeth, setDrivingTeeth] = useState(20);
  const [drivenTeeth, setDrivenTeeth] = useState(60);
  const [inputTorque, setInputTorque] = useState(10);
  const [inputRpm, setInputRpm] = useState(1800);
  const [velocity, setVelocity] = useState(2);
  const [area, setArea] = useState(0.005);
  const [density, setDensity] = useState(1000);
  const [diameter, setDiameter] = useState(0.05);
  const [viscosity, setViscosity] = useState(0.001);

  return (
    <SectionCard title="Engenharia Mecânica" description="Torque/potência, engrenagens e mecânica dos fluidos">
      <ToolHeader toolId={tool.id} name="" description="" />
      <Pills options={['torque', 'gears', 'fluids']} value={mode} onChange={(v) => setMode(v as typeof mode)} labels={{ torque: 'Torque/Potência', gears: 'Engrenagens', fluids: 'Fluidos' }} />

      {mode === 'torque' && (
        <>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <Field label="Torque (N·m)" value={torque} onChange={setTorque} />
            <Field label="Rotação (RPM)" value={rpm} onChange={setRpm} />
          </div>
          <ResultPanel {...torquePower(torque, rpm)} results={torquePower(torque, rpm).results.map((r) => ({ ...r, value: formatNumber(r.value) }))} />
        </>
      )}

      {mode === 'gears' && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <Field label="Dentes motora (Z₁)" value={drivingTeeth} onChange={setDrivingTeeth} />
            <Field label="Dentes movida (Z₂)" value={drivenTeeth} onChange={setDrivenTeeth} />
            <Field label="Torque de entrada (N·m)" value={inputTorque} onChange={setInputTorque} />
            <Field label="Rotação de entrada (RPM)" value={inputRpm} onChange={setInputRpm} />
          </div>
          <ResultPanel {...gearRatio(drivingTeeth, drivenTeeth, inputTorque, inputRpm)} results={gearRatio(drivingTeeth, drivenTeeth, inputTorque, inputRpm).results.map((r) => ({ ...r, value: formatNumber(r.value) }))} />
        </>
      )}

      {mode === 'fluids' && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
            <Field label="Velocidade (m/s)" value={velocity} onChange={setVelocity} />
            <Field label="Área da seção (m²)" value={area} onChange={setArea} />
            <Field label="Densidade (kg/m³)" value={density} onChange={setDensity} />
            <Field label="Diâmetro (m)" value={diameter} onChange={setDiameter} />
            <Field label="Viscosidade (Pa·s)" value={viscosity} onChange={setViscosity} />
          </div>
          <ResultPanel {...fluidFlow(velocity, area, density, diameter, viscosity)} results={fluidFlow(velocity, area, density, diameter, viscosity).results.map((r) => ({ ...r, value: formatNumber(r.value) }))} />
        </>
      )}
    </SectionCard>
  );
}

function ComputerTool() {
  const tool = findToolById('eng-comp-base')!;
  const [mode, setMode] = useState<'base' | 'boolean' | 'complexity'>('base');
  const [baseValue, setBaseValue] = useState('255');
  const [fromBase, setFromBase] = useState(10);
  const [toBase, setToBase] = useState(2);

  const [boolExpr, setBoolExpr] = useState('A AND (B OR NOT C)');
  const varNames = Array.from(new Set(boolExpr.match(/\b[A-Za-z]+\b/g)?.filter((w) => !['AND', 'OR', 'NOT', 'XOR'].includes(w.toUpperCase())) ?? []));

  let converted = '';
  let baseError: string | null = null;
  try { converted = convertBase(baseValue, fromBase, toBase); } catch (e) { baseError = e instanceof Error ? e.message : 'Erro'; }

  let table: { inputs: boolean[]; output: boolean }[] = [];
  let boolError: string | null = null;
  try { table = varNames.length > 0 && varNames.length <= 4 ? truthTable(varNames, boolExpr) : []; } catch (e) { boolError = e instanceof Error ? e.message : 'Erro na expressão'; }

  const complexity = complexityTable([4, 8, 16, 32]);

  return (
    <SectionCard title="Engenharia de Computação" description="Conversão de base, lógica booleana e complexidade assintótica">
      <ToolHeader toolId={tool.id} name="" description="" />
      <Pills options={['base', 'boolean', 'complexity']} value={mode} onChange={(v) => setMode(v as typeof mode)} labels={{ base: 'Conversor de Base', boolean: 'Lógica Booleana', complexity: 'Complexidade' }} />

      {mode === 'base' && (
        <>
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div><label className={labelClass}>Valor</label><input value={baseValue} onChange={(e) => setBaseValue(e.target.value)} className={`${inputClass} font-mono`} /></div>
            <div><label className={labelClass}>Base de origem</label><select value={fromBase} onChange={(e) => setFromBase(Number(e.target.value))} className={inputClass}><option value={2}>Binário (2)</option><option value={8}>Octal (8)</option><option value={10}>Decimal (10)</option><option value={16}>Hexadecimal (16)</option></select></div>
            <div><label className={labelClass}>Base de destino</label><select value={toBase} onChange={(e) => setToBase(Number(e.target.value))} className={inputClass}><option value={2}>Binário (2)</option><option value={8}>Octal (8)</option><option value={10}>Decimal (10)</option><option value={16}>Hexadecimal (16)</option></select></div>
          </div>
          {baseError ? <p className="text-xs text-rose-400">{baseError}</p> : <ResultPanel results={[{ label: 'Resultado', value: converted }]} />}
        </>
      )}

      {mode === 'boolean' && (
        <>
          <label className={labelClass}>Expressão (AND/OR/NOT/XOR, variáveis A-Z)</label>
          <input value={boolExpr} onChange={(e) => setBoolExpr(e.target.value)} className={`${inputClass} font-mono mb-3`} />
          {boolError && <p className="text-xs text-rose-400 mb-2">{boolError}</p>}
          {table.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-xs">
                <thead><tr className="bg-black/30">{varNames.map((v) => <th key={v} className="px-3 py-2 text-slate-400 font-mono">{v}</th>)}<th className="px-3 py-2 text-violet-300 font-mono">Resultado</th></tr></thead>
                <tbody>
                  {table.map((row, i) => (
                    <tr key={i} className="border-t border-white/5">
                      {row.inputs.map((val, j) => <td key={j} className="px-3 py-1.5 text-center font-mono text-slate-300">{val ? '1' : '0'}</td>)}
                      <td className={`px-3 py-1.5 text-center font-mono font-bold ${row.output ? 'text-emerald-400' : 'text-rose-400'}`}>{row.output ? '1' : '0'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {mode === 'complexity' && (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full text-xs">
            <thead><tr className="bg-black/30"><th className="px-3 py-2 text-slate-400">n</th><th className="px-3 py-2 text-slate-400">log₂n</th><th className="px-3 py-2 text-slate-400">n²</th><th className="px-3 py-2 text-slate-400">n³</th><th className="px-3 py-2 text-slate-400">2ⁿ</th></tr></thead>
            <tbody>
              {complexity.map((row) => (
                <tr key={row.n} className="border-t border-white/5 font-mono text-slate-200">
                  <td className="px-3 py-1.5 text-center">{row.n}</td>
                  <td className="px-3 py-1.5 text-center">{formatNumber(row.logN)}</td>
                  <td className="px-3 py-1.5 text-center">{formatNumber(row.n2)}</td>
                  <td className="px-3 py-1.5 text-center">{formatNumber(row.n3)}</td>
                  <td className="px-3 py-1.5 text-center">{Number.isFinite(row.twoPowN) ? formatNumber(row.twoPowN) : '∞'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}
