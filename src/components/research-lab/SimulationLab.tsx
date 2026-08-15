import { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Download } from 'lucide-react';
import { findToolById, RESEARCH_LAB_TOOLS } from '../../data/researchLabTools';
import { ToolHeader, SectionCard, ComingSoon, StatTile, buttonPrimaryClass, buttonGhostClass, inputClass, labelClass, formatNumber } from './ResearchLabUI';

const SUB_TABS = [
  { id: 'projectile', label: 'Projéteis' },
  { id: 'pendulum', label: 'Pêndulo Simples' },
  { id: 'spring', label: 'Massa-Mola' },
  { id: 'more', label: 'Outras Simulações' },
] as const;

type SubTab = (typeof SUB_TABS)[number]['id'];

interface SimulationLabProps {
  initialSubTab?: string | null;
}

export default function SimulationLab({ initialSubTab }: SimulationLabProps) {
  const [tab, setTab] = useState<SubTab>((initialSubTab as SubTab) || 'projectile');

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap gap-2">
        {SUB_TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border transition-colors ${tab === t.id ? 'bg-violet-500/15 border-violet-500/40 text-violet-300' : 'border-white/10 text-slate-400 hover:text-white'}`}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'projectile' && <ProjectileSimulation />}
      {tab === 'pendulum' && <PendulumSimulation />}
      {tab === 'spring' && <SpringMassSimulation />}
      {tab === 'more' && <MoreSimulations />}
    </div>
  );
}

function downloadCsv(filename: string, headers: string[], rows: (number | string)[][]) {
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function SimControls({ running, onToggle, onReset, speed, onSpeedChange, onExport }: {
  running: boolean; onToggle: () => void; onReset: () => void; speed: number; onSpeedChange: (v: number) => void; onExport: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 mb-4">
      <button onClick={onToggle} className={buttonPrimaryClass}>
        {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />} {running ? 'Pausar' : 'Iniciar'}
      </button>
      <button onClick={onReset} className={buttonGhostClass}><RotateCcw className="w-3.5 h-3.5" /> Reiniciar</button>
      <div className="flex items-center gap-2">
        <label className="text-[10px] uppercase text-slate-500 font-bold">Velocidade</label>
        <input type="range" min={0.25} max={3} step={0.25} value={speed} onChange={(e) => onSpeedChange(Number(e.target.value))} className="accent-violet-500" />
        <span className="text-[10px] text-slate-400 font-mono">{speed}x</span>
      </div>
      <button onClick={onExport} className={buttonGhostClass}><Download className="w-3.5 h-3.5" /> Exportar CSV</button>
    </div>
  );
}

function ProjectileSimulation() {
  const tool = findToolById('sim-projectile')!;
  const [v0, setV0] = useState(30);
  const [angle, setAngle] = useState(45);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [time, setTime] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const trailRef = useRef<{ t: number; x: number; y: number }[]>([]);
  const frameRef = useRef<number>(0);

  const g = 9.8;
  const angleRad = (angle * Math.PI) / 180;
  const vx0 = v0 * Math.cos(angleRad);
  const vy0 = v0 * Math.sin(angleRad);
  const totalFlightTime = (2 * vy0) / g;

  const reset = () => { setRunning(false); setTime(0); trailRef.current = []; draw(0); };

  function draw(t: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);

    const maxRange = (v0 * v0 * Math.sin(2 * angleRad)) / g || 1;
    const maxHeight = (vy0 * vy0) / (2 * g) || 1;
    const scaleX = (width - 40) / (maxRange * 1.2);
    const scaleY = (height - 40) / (maxHeight * 1.4);
    const scale = Math.min(scaleX, scaleY);

    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath(); ctx.moveTo(20, height - 20); ctx.lineTo(width - 20, height - 20); ctx.stroke();

    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    trailRef.current.forEach((p, i) => {
      const px = 20 + p.x * scale;
      const py = height - 20 - p.y * scale;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();

    const x = vx0 * t;
    const y = Math.max(0, vy0 * t - 0.5 * g * t * t);
    const px = 20 + x * scale;
    const py = height - 20 - y * scale;
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
  }

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const step = (now: number) => {
      const dt = ((now - last) / 1000) * speed;
      last = now;
      setTime((prevTime) => {
        const nextTime = Math.min(totalFlightTime, prevTime + dt);
        const x = vx0 * nextTime;
        const y = Math.max(0, vy0 * nextTime - 0.5 * g * nextTime * nextTime);
        trailRef.current.push({ t: nextTime, x, y });
        draw(nextTime);
        if (nextTime >= totalFlightTime) setRunning(false);
        return nextTime;
      });
      frameRef.current = requestAnimationFrame(step);
    };
    frameRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, speed]);

  useEffect(() => { draw(time); }, [v0, angle]); // eslint-disable-line react-hooks/exhaustive-deps

  const currentX = vx0 * time;
  const currentY = Math.max(0, vy0 * time - 0.5 * g * time * time);

  return (
    <SectionCard title="Movimento de Projéteis" description="Simulação interativa de lançamento oblíquo">
      <ToolHeader toolId={tool.id} name="" description="" />
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div><label className={labelClass}>Velocidade inicial (m/s)</label><input type="number" value={v0} onChange={(e) => { setV0(Number(e.target.value)); reset(); }} className={inputClass} /></div>
        <div><label className={labelClass}>Ângulo (°)</label><input type="number" value={angle} onChange={(e) => { setAngle(Number(e.target.value)); reset(); }} className={inputClass} /></div>
      </div>
      <SimControls running={running} onToggle={() => setRunning((r) => !r)} onReset={reset} speed={speed} onSpeedChange={setSpeed} onExport={() => downloadCsv('projetil.csv', ['t', 'x', 'y'], trailRef.current.map((p) => [p.t.toFixed(3), p.x.toFixed(3), p.y.toFixed(3)]))} />
      <canvas ref={canvasRef} width={700} height={320} className="w-full rounded-xl border border-white/10 bg-black/30" />
      <div className="grid grid-cols-3 gap-3 mt-4">
        <StatTile label="Tempo" value={`${formatNumber(time)} s`} />
        <StatTile label="Posição X" value={`${formatNumber(currentX)} m`} />
        <StatTile label="Altura Y" value={`${formatNumber(currentY)} m`} />
      </div>
    </SectionCard>
  );
}

function PendulumSimulation() {
  const tool = findToolById('sim-pendulum')!;
  const [length, setLength] = useState(2);
  const [initialAngle, setInitialAngle] = useState(30);
  const [damping, setDamping] = useState(0.02);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);
  const stateRef = useRef({ theta: (initialAngle * Math.PI) / 180, omega: 0, t: 0 });
  const historyRef = useRef<{ t: number; theta: number }[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number>(0);
  const [, forceTick] = useState(0);

  const g = 9.8;

  const reset = () => {
    setRunning(false);
    stateRef.current = { theta: (initialAngle * Math.PI) / 180, omega: 0, t: 0 };
    historyRef.current = [];
    forceTick((n) => n + 1);
    draw();
  };

  function draw() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    const pivotX = width / 2, pivotY = 30;
    const pxLength = Math.min(height - 60, 220);
    const bobX = pivotX + pxLength * Math.sin(stateRef.current.theta);
    const bobY = pivotY + pxLength * Math.cos(stateRef.current.theta);
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath(); ctx.moveTo(pivotX, pivotY); ctx.lineTo(bobX, bobY); ctx.stroke();
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath(); ctx.arc(pivotX, pivotY, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a855f7';
    ctx.beginPath(); ctx.arc(bobX, bobY, 14, 0, Math.PI * 2); ctx.fill();
  }

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, ((now - last) / 1000) * speed);
      last = now;
      const s = stateRef.current;
      const alpha = -(g / length) * Math.sin(s.theta) - damping * s.omega;
      s.omega += alpha * dt;
      s.theta += s.omega * dt;
      s.t += dt;
      historyRef.current.push({ t: s.t, theta: s.theta });
      draw();
      forceTick((n) => n + 1);
      frameRef.current = requestAnimationFrame(step);
    };
    frameRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameRef.current);
  }, [running, speed, length, damping]);

  useEffect(() => { draw(); }, [length, initialAngle]);

  const period = 2 * Math.PI * Math.sqrt(length / g);

  return (
    <SectionCard title="Pêndulo Simples" description="Com amortecimento opcional">
      <ToolHeader toolId={tool.id} name="" description="" />
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div><label className={labelClass}>Comprimento (m)</label><input type="number" value={length} onChange={(e) => { setLength(Number(e.target.value)); reset(); }} className={inputClass} /></div>
        <div><label className={labelClass}>Ângulo inicial (°)</label><input type="number" value={initialAngle} onChange={(e) => { setInitialAngle(Number(e.target.value)); reset(); }} className={inputClass} /></div>
        <div><label className={labelClass}>Amortecimento</label><input type="number" step="0.01" value={damping} onChange={(e) => setDamping(Number(e.target.value))} className={inputClass} /></div>
      </div>
      <SimControls running={running} onToggle={() => setRunning((r) => !r)} onReset={reset} speed={speed} onSpeedChange={setSpeed} onExport={() => downloadCsv('pendulo.csv', ['t', 'theta_rad'], historyRef.current.map((p) => [p.t.toFixed(3), p.theta.toFixed(4)]))} />
      <canvas ref={canvasRef} width={700} height={280} className="w-full rounded-xl border border-white/10 bg-black/30" />
      <div className="grid grid-cols-3 gap-3 mt-4">
        <StatTile label="Período teórico" value={`${formatNumber(period)} s`} />
        <StatTile label="Ângulo atual" value={`${formatNumber((stateRef.current.theta * 180) / Math.PI)}°`} />
        <StatTile label="Tempo" value={`${formatNumber(stateRef.current.t)} s`} />
      </div>
    </SectionCard>
  );
}

function SpringMassSimulation() {
  const tool = findToolById('sim-spring')!;
  const [mass, setMass] = useState(1);
  const [stiffness, setStiffness] = useState(20);
  const [amplitude, setAmplitude] = useState(1.5);
  const [damping, setDamping] = useState(0.1);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);
  const stateRef = useRef({ x: amplitude, v: 0, t: 0 });
  const historyRef = useRef<{ t: number; x: number }[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number>(0);
  const [, forceTick] = useState(0);

  const reset = () => {
    setRunning(false);
    stateRef.current = { x: amplitude, v: 0, t: 0 };
    historyRef.current = [];
    forceTick((n) => n + 1);
    draw();
  };

  function draw() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    const centerY = height / 2;
    const scale = 80;
    const massX = width / 2 + stateRef.current.x * scale;

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    const coils = 12;
    for (let i = 0; i <= coils; i++) {
      const px = (i / coils) * massX;
      const py = centerY + (i % 2 === 0 ? -10 : 10);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.fillStyle = '#a855f7';
    ctx.fillRect(massX - 20, centerY - 20, 40, 40);
  }

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, ((now - last) / 1000) * speed);
      last = now;
      const s = stateRef.current;
      const acceleration = (-stiffness * s.x - damping * s.v) / mass;
      s.v += acceleration * dt;
      s.x += s.v * dt;
      s.t += dt;
      historyRef.current.push({ t: s.t, x: s.x });
      draw();
      forceTick((n) => n + 1);
      frameRef.current = requestAnimationFrame(step);
    };
    frameRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameRef.current);
  }, [running, speed, mass, stiffness, damping]);

  useEffect(() => { draw(); }, [amplitude]);

  const angularFrequency = Math.sqrt(stiffness / mass);
  const period = (2 * Math.PI) / angularFrequency;

  return (
    <SectionCard title="Sistema Massa-Mola" description="Oscilador harmônico simples, com amortecimento opcional">
      <ToolHeader toolId={tool.id} name="" description="" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        <div><label className={labelClass}>Massa (kg)</label><input type="number" value={mass} onChange={(e) => { setMass(Number(e.target.value)); reset(); }} className={inputClass} /></div>
        <div><label className={labelClass}>Rigidez k (N/m)</label><input type="number" value={stiffness} onChange={(e) => { setStiffness(Number(e.target.value)); reset(); }} className={inputClass} /></div>
        <div><label className={labelClass}>Amplitude inicial (m)</label><input type="number" value={amplitude} onChange={(e) => { setAmplitude(Number(e.target.value)); reset(); }} className={inputClass} /></div>
        <div><label className={labelClass}>Amortecimento</label><input type="number" step="0.01" value={damping} onChange={(e) => setDamping(Number(e.target.value))} className={inputClass} /></div>
      </div>
      <SimControls running={running} onToggle={() => setRunning((r) => !r)} onReset={reset} speed={speed} onSpeedChange={setSpeed} onExport={() => downloadCsv('massa-mola.csv', ['t', 'x'], historyRef.current.map((p) => [p.t.toFixed(3), p.x.toFixed(4)]))} />
      <canvas ref={canvasRef} width={700} height={200} className="w-full rounded-xl border border-white/10 bg-black/30" />
      <div className="grid grid-cols-3 gap-3 mt-4">
        <StatTile label="Período teórico" value={`${formatNumber(period)} s`} />
        <StatTile label="Posição atual" value={`${formatNumber(stateRef.current.x)} m`} />
        <StatTile label="Tempo" value={`${formatNumber(stateRef.current.t)} s`} />
      </div>
    </SectionCard>
  );
}

function MoreSimulations() {
  const pending = RESEARCH_LAB_TOOLS.filter((t) => t.category === 'simulation' && !t.available);
  return (
    <SectionCard title="Outras Simulações" description="Ainda não implementadas nesta primeira versão">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {pending.map((t) => <ComingSoon key={t.id} name={t.name} />)}
      </div>
    </SectionCard>
  );
}
