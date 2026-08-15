import { useState } from 'react';
import {
  kinematicsUav, projectileMotion, newtonForce, frictionForce, workEnergyPower,
  momentumCollision, circularMotion, gravitation, convertTemperature, heatEnergy, idealGasLaw,
  ohmsLaw, resistorsSeries, resistorsParallel, waveProperties, snellsLaw, thinLensEquation,
  relativisticEffects, photoelectricEffect, deBroglieWavelength, radioactiveDecay,
} from '../../utils/researchLabPhysics';
import { findToolById } from '../../data/researchLabTools';
import { ResultPanel, ToolHeader, SectionCard, inputClass, labelClass, formatNumber } from './ResearchLabUI';

const SUB_TABS = [
  { id: 'mechanics', label: 'Mecânica' },
  { id: 'thermodynamics', label: 'Termodinâmica' },
  { id: 'electricity', label: 'Eletricidade' },
  { id: 'waves', label: 'Ondas' },
  { id: 'optics', label: 'Óptica' },
  { id: 'modern', label: 'Física Moderna' },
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

interface PhysicsLabProps {
  initialSubTab?: string | null;
}

export default function PhysicsLab({ initialSubTab }: PhysicsLabProps) {
  const [tab, setTab] = useState<SubTab>((initialSubTab as SubTab) || 'mechanics');

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap gap-2">
        {SUB_TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border transition-colors ${tab === t.id ? 'bg-violet-500/15 border-violet-500/40 text-violet-300' : 'border-white/10 text-slate-400 hover:text-white'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'mechanics' && <MechanicsTool />}
      {tab === 'thermodynamics' && <ThermodynamicsTool />}
      {tab === 'electricity' && <ElectricityTool />}
      {tab === 'waves' && <WavesTool />}
      {tab === 'optics' && <OpticsTool />}
      {tab === 'modern' && <ModernPhysicsTool />}
    </div>
  );
}

const MECHANICS_MODES = ['kinematics', 'projectile', 'newton', 'energy', 'momentum', 'circular', 'gravitation'] as const;
const MECHANICS_LABELS: Record<(typeof MECHANICS_MODES)[number], string> = {
  kinematics: 'Cinemática', projectile: 'Projéteis', newton: 'Newton', energy: 'Energia', momentum: 'Momento/Colisões', circular: 'M. Circular', gravitation: 'Gravitação',
};

function MechanicsTool() {
  const tool = findToolById('phys-kinematics')!;
  const [mode, setMode] = useState<(typeof MECHANICS_MODES)[number]>('kinematics');
  const [v0, setV0] = useState(10);
  const [a, setA] = useState(2);
  const [t, setT] = useState(5);
  const [angle, setAngle] = useState(45);
  const [mass, setMass] = useState(10);
  const [normalForce, setNormalForce] = useState(98);
  const [mu, setMu] = useState(0.3);
  const [velocity, setVelocity] = useState(5);
  const [height, setHeight] = useState(10);
  const [m2, setM2] = useState(5);
  const [v2, setV2] = useState(-2);
  const [elastic, setElastic] = useState(true);
  const [radius, setRadius] = useState(2);
  const [period, setPeriod] = useState(4);
  const [bigMass1, setBigMass1] = useState(5.97e24);
  const [bigMass2, setBigMass2] = useState(1000);
  const [distance, setDistance] = useState(6.4e6);

  const output =
    mode === 'kinematics' ? kinematicsUav(v0, a, t) :
    mode === 'projectile' ? projectileMotion(v0, angle) :
    mode === 'newton' ? newtonForce(mass, a) :
    mode === 'energy' ? workEnergyPower(mass, velocity, height, t) :
    mode === 'momentum' ? momentumCollision(mass, velocity, m2, v2, elastic) :
    mode === 'circular' ? circularMotion(radius, period) :
    gravitation(bigMass1, bigMass2, distance);

  return (
    <SectionCard title="Mecânica" description="Cinemática, projéteis, leis de Newton, energia, momento, movimento circular e gravitação">
      <ToolHeader toolId={tool.id} name="" description="" />
      <Pills options={MECHANICS_MODES} value={mode} onChange={(v) => setMode(v as typeof mode)} labels={MECHANICS_LABELS} />

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
        {mode === 'kinematics' && <><Field label="v₀ (m/s)" value={v0} onChange={setV0} /><Field label="a (m/s²)" value={a} onChange={setA} /><Field label="t (s)" value={t} onChange={setT} /></>}
        {mode === 'projectile' && <><Field label="v₀ (m/s)" value={v0} onChange={setV0} /><Field label="Ângulo (°)" value={angle} onChange={setAngle} /></>}
        {mode === 'newton' && <><Field label="Massa (kg)" value={mass} onChange={setMass} /><Field label="Aceleração (m/s²)" value={a} onChange={setA} /><Field label="Força normal (N)" value={normalForce} onChange={setNormalForce} /><Field label="Coeficiente de atrito (μ)" value={mu} onChange={setMu} /></>}
        {mode === 'energy' && <><Field label="Massa (kg)" value={mass} onChange={setMass} /><Field label="Velocidade (m/s)" value={velocity} onChange={setVelocity} /><Field label="Altura (m)" value={height} onChange={setHeight} /><Field label="Tempo (s)" value={t} onChange={setT} /></>}
        {mode === 'momentum' && <><Field label="m₁ (kg)" value={mass} onChange={setMass} /><Field label="v₁ (m/s)" value={velocity} onChange={setVelocity} /><Field label="m₂ (kg)" value={m2} onChange={setM2} /><Field label="v₂ (m/s)" value={v2} onChange={setV2} /></>}
        {mode === 'circular' && <><Field label="Raio (m)" value={radius} onChange={setRadius} /><Field label="Período (s)" value={period} onChange={setPeriod} /></>}
        {mode === 'gravitation' && <><Field label="m₁ (kg)" value={bigMass1} onChange={setBigMass1} /><Field label="m₂ (kg)" value={bigMass2} onChange={setBigMass2} /><Field label="Distância (m)" value={distance} onChange={setDistance} /></>}
      </div>

      {mode === 'newton' && (
        <div className="mb-4">
          <ResultPanel formula="Força de atrito: Fat = μN" results={[{ label: 'Força de atrito', value: formatNumber(frictionForce(normalForce, mu).results[0].value), unit: 'N' }]} />
        </div>
      )}

      {mode === 'momentum' && (
        <label className="flex items-center gap-2 text-xs text-slate-300 mb-3">
          <input type="checkbox" checked={elastic} onChange={(e) => setElastic(e.target.checked)} /> Colisão elástica (desmarque para perfeitamente inelástica)
        </label>
      )}

      <ResultPanel
        formula={output.formula}
        results={output.results.map((r) => ({ label: r.label, value: formatNumber(r.value), unit: r.unit }))}
        save={{ toolId: tool.id, toolName: `Mecânica: ${MECHANICS_LABELS[mode]}`, type: 'calculation', title: `Mecânica: ${MECHANICS_LABELS[mode]}`, payload: output }}
      />
    </SectionCard>
  );
}

function ThermodynamicsTool() {
  const tool = findToolById('phys-temp')!;
  const [mode, setMode] = useState<'temperature' | 'heat' | 'gas'>('temperature');
  const [temp, setTemp] = useState(25);
  const [unit, setUnit] = useState<'C' | 'K' | 'F'>('C');
  const [mass, setMass] = useState(1);
  const [specificHeat, setSpecificHeat] = useState(4186);
  const [deltaT, setDeltaT] = useState(10);
  const [pressure, setPressure] = useState(101325);
  const [volume, setVolume] = useState(0.0224);
  const [moles, setMoles] = useState(1);

  const converted = convertTemperature(temp, unit);

  return (
    <SectionCard title="Termodinâmica" description="Temperatura, calor e gases ideais">
      <ToolHeader toolId={tool.id} name="" description="" />
      <Pills options={['temperature', 'heat', 'gas'] as const} value={mode} onChange={(v) => setMode(v as typeof mode)} labels={{ temperature: 'Temperatura', heat: 'Calor', gas: 'Gases Ideais' }} />

      {mode === 'temperature' && (
        <>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <Field label="Valor" value={temp} onChange={setTemp} />
            <div>
              <label className={labelClass}>Unidade de origem</label>
              <select value={unit} onChange={(e) => setUnit(e.target.value as 'C' | 'K' | 'F')} className={inputClass}>
                <option value="C">Celsius (°C)</option><option value="K">Kelvin (K)</option><option value="F">Fahrenheit (°F)</option>
              </select>
            </div>
          </div>
          <ResultPanel results={[{ label: '°C', value: formatNumber(converted.C) }, { label: 'K', value: formatNumber(converted.K) }, { label: '°F', value: formatNumber(converted.F) }]} />
        </>
      )}

      {mode === 'heat' && (
        <>
          <div className="grid grid-cols-3 gap-3 mb-4">
            <Field label="Massa (kg)" value={mass} onChange={setMass} />
            <Field label="Calor específico (J/kg·K)" value={specificHeat} onChange={setSpecificHeat} />
            <Field label="ΔT (K)" value={deltaT} onChange={setDeltaT} />
          </div>
          <ResultPanel {...heatEnergy(mass, specificHeat, deltaT)} results={heatEnergy(mass, specificHeat, deltaT).results.map((r) => ({ ...r, value: formatNumber(r.value) }))} />
        </>
      )}

      {mode === 'gas' && (
        <>
          <div className="grid grid-cols-3 gap-3 mb-4">
            <Field label="Pressão (Pa)" value={pressure} onChange={setPressure} />
            <Field label="Volume (m³)" value={volume} onChange={setVolume} />
            <Field label="Mols (n)" value={moles} onChange={setMoles} />
          </div>
          <ResultPanel {...idealGasLaw(pressure, volume, moles)} results={idealGasLaw(pressure, volume, moles).results.map((r) => ({ ...r, value: formatNumber(r.value) }))} />
        </>
      )}
    </SectionCard>
  );
}

function ElectricityTool() {
  const tool = findToolById('phys-ohm')!;
  const [mode, setMode] = useState<'ohm' | 'series' | 'parallel'>('ohm');
  const [voltage, setVoltage] = useState<number | undefined>(12);
  const [resistance, setResistance] = useState<number | undefined>(4);
  const [current, setCurrent] = useState<number | undefined>(undefined);
  const [resistorsText, setResistorsText] = useState('10, 20, 30');

  const resistorValues = resistorsText.split(',').map((v) => Number(v.trim())).filter((v) => !Number.isNaN(v) && v > 0);

  return (
    <SectionCard title="Eletricidade" description="Lei de Ohm, potência e associação de resistores">
      <ToolHeader toolId={tool.id} name="" description="" />
      <Pills options={['ohm', 'series', 'parallel'] as const} value={mode} onChange={(v) => setMode(v as typeof mode)} labels={{ ohm: 'Lei de Ohm', series: 'Resistores em Série', parallel: 'Resistores em Paralelo' }} />

      {mode === 'ohm' && (
        <>
          <p className="text-xs text-slate-500 mb-3">Preencha duas grandezas e deixe a terceira em branco (0) para calcular.</p>
          <div className="grid grid-cols-3 gap-3 mb-4">
            <Field label="Tensão (V)" value={voltage ?? 0} onChange={(v) => setVoltage(v || undefined)} />
            <Field label="Resistência (Ω)" value={resistance ?? 0} onChange={(v) => setResistance(v || undefined)} />
            <Field label="Corrente (A)" value={current ?? 0} onChange={(v) => setCurrent(v || undefined)} />
          </div>
          <ResultPanel {...ohmsLaw(voltage, resistance, current)} results={ohmsLaw(voltage, resistance, current).results.map((r) => ({ ...r, value: formatNumber(r.value) }))} />
        </>
      )}

      {(mode === 'series' || mode === 'parallel') && (
        <>
          <label className={labelClass}>Resistores (Ω, separados por vírgula)</label>
          <input value={resistorsText} onChange={(e) => setResistorsText(e.target.value)} className={`${inputClass} font-mono mb-4`} />
          {resistorValues.length > 0 && (
            <ResultPanel {...(mode === 'series' ? resistorsSeries(resistorValues) : resistorsParallel(resistorValues))} results={(mode === 'series' ? resistorsSeries(resistorValues) : resistorsParallel(resistorValues)).results.map((r) => ({ ...r, value: formatNumber(r.value) }))} />
          )}
        </>
      )}
    </SectionCard>
  );
}

function WavesTool() {
  const tool = findToolById('phys-waves')!;
  const [frequency, setFrequency] = useState<number | undefined>(440);
  const [wavelength, setWavelength] = useState<number | undefined>(undefined);
  const [speed, setSpeed] = useState(343);

  const output = waveProperties(frequency, wavelength, speed);

  return (
    <SectionCard title="Ondas" description="Frequência, período, comprimento de onda e velocidade (v = f·λ)">
      <ToolHeader toolId={tool.id} name="" description="" />
      <div className="grid grid-cols-3 gap-3 mb-4">
        <Field label="Frequência (Hz)" value={frequency ?? 0} onChange={(v) => setFrequency(v || undefined)} />
        <Field label="Comprimento de onda (m)" value={wavelength ?? 0} onChange={(v) => setWavelength(v || undefined)} />
        <Field label="Velocidade de propagação (m/s)" value={speed} onChange={setSpeed} />
      </div>
      <p className="text-[10px] text-slate-500 mb-3">Padrão: velocidade do som no ar (343 m/s). Use 299792458 para luz.</p>
      <ResultPanel {...output} results={output.results.map((r) => ({ ...r, value: formatNumber(r.value) }))} />
    </SectionCard>
  );
}

function OpticsTool() {
  const tool = findToolById('phys-optics')!;
  const [mode, setMode] = useState<'refraction' | 'lens'>('refraction');
  const [n1, setN1] = useState(1);
  const [angle1, setAngle1] = useState(30);
  const [n2, setN2] = useState(1.5);
  const [focal, setFocal] = useState(10);
  const [objectDist, setObjectDist] = useState(20);

  return (
    <SectionCard title="Óptica" description="Refração (Lei de Snell) e lentes finas">
      <ToolHeader toolId={tool.id} name="" description="" />
      <Pills options={['refraction', 'lens'] as const} value={mode} onChange={(v) => setMode(v as typeof mode)} labels={{ refraction: 'Refração', lens: 'Lentes' }} />

      {mode === 'refraction' && (
        <>
          <div className="grid grid-cols-3 gap-3 mb-4">
            <Field label="n₁ (meio de origem)" value={n1} onChange={setN1} />
            <Field label="Ângulo incidente (°)" value={angle1} onChange={setAngle1} />
            <Field label="n₂ (meio de destino)" value={n2} onChange={setN2} />
          </div>
          <ResultPanel {...snellsLaw(n1, angle1, n2)} results={snellsLaw(n1, angle1, n2).results.map((r) => ({ ...r, value: formatNumber(r.value) }))} />
        </>
      )}

      {mode === 'lens' && (
        <>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <Field label="Distância focal (f)" value={focal} onChange={setFocal} />
            <Field label="Distância do objeto (p)" value={objectDist} onChange={setObjectDist} />
          </div>
          <ResultPanel {...thinLensEquation(focal, objectDist)} results={thinLensEquation(focal, objectDist).results.map((r) => ({ ...r, value: formatNumber(r.value) }))} />
        </>
      )}
    </SectionCard>
  );
}

const MODERN_MODES = ['relativity', 'photoelectric', 'debroglie', 'decay'] as const;

function ModernPhysicsTool() {
  const tool = findToolById('phys-relativity')!;
  const [mode, setMode] = useState<(typeof MODERN_MODES)[number]>('relativity');
  const [velocity, setVelocity] = useState(1.5e8);
  const [properTime, setProperTime] = useState(1);
  const [properLength, setProperLength] = useState(1);
  const [frequency, setFrequency] = useState(6e14);
  const [workFunction, setWorkFunction] = useState(2.1);
  const [particleMass, setParticleMass] = useState(9.109e-31);
  const [particleVelocity, setParticleVelocity] = useState(2e6);
  const [initialQty, setInitialQty] = useState(1000);
  const [halfLife, setHalfLife] = useState(5730);
  const [elapsed, setElapsed] = useState(1000);

  const output =
    mode === 'relativity' ? relativisticEffects(velocity, properTime, properLength) :
    mode === 'photoelectric' ? photoelectricEffect(frequency, workFunction) :
    mode === 'debroglie' ? deBroglieWavelength(particleMass, particleVelocity) :
    radioactiveDecay(initialQty, halfLife, elapsed);

  return (
    <SectionCard title="Física Moderna" description="Relatividade, efeito fotoelétrico, De Broglie e decaimento radioativo">
      <ToolHeader toolId={tool.id} name="" description="" />
      <Pills options={MODERN_MODES} value={mode} onChange={(v) => setMode(v as typeof mode)} labels={{ relativity: 'Relatividade', photoelectric: 'Efeito Fotoelétrico', debroglie: 'De Broglie', decay: 'Decaimento Radioativo' }} />

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
        {mode === 'relativity' && <><Field label="Velocidade (m/s)" value={velocity} onChange={setVelocity} /><Field label="Tempo próprio (s)" value={properTime} onChange={setProperTime} /><Field label="Comprimento próprio (m)" value={properLength} onChange={setProperLength} /></>}
        {mode === 'photoelectric' && <><Field label="Frequência (Hz)" value={frequency} onChange={setFrequency} /><Field label="Função trabalho (eV)" value={workFunction} onChange={setWorkFunction} /></>}
        {mode === 'debroglie' && <><Field label="Massa (kg)" value={particleMass} onChange={setParticleMass} /><Field label="Velocidade (m/s)" value={particleVelocity} onChange={setParticleVelocity} /></>}
        {mode === 'decay' && <><Field label="Quantidade inicial" value={initialQty} onChange={setInitialQty} /><Field label="Meia-vida" value={halfLife} onChange={setHalfLife} /><Field label="Tempo decorrido" value={elapsed} onChange={setElapsed} /></>}
      </div>

      <ResultPanel formula={output.formula} results={output.results.map((r) => ({ ...r, value: formatNumber(r.value) }))} />
    </SectionCard>
  );
}
