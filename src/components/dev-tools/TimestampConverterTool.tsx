import { useMemo, useState } from 'react';
import { Clock } from 'lucide-react';
import { ToolPanel, CopyButton, inputClass, labelClass, buttonGhostClass } from './DevToolsUI';

function OutputRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className={labelClass}>{label}</label>
        <CopyButton getText={() => value} className={!value ? 'opacity-40 pointer-events-none' : ''} />
      </div>
      <code className="block w-full rounded-lg border border-white/10 bg-black/30 p-3 text-xs font-mono text-violet-300 break-all min-h-[2.75rem]">
        {value || '—'}
      </code>
    </div>
  );
}

function toLocalDateTimeInputValue(date: Date): string {
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export default function TimestampConverterTool() {
  const [unixValue, setUnixValue] = useState('');
  const [unixUnit, setUnixUnit] = useState<'seconds' | 'milliseconds'>('seconds');
  const [dateTimeValue, setDateTimeValue] = useState('');

  const unixDate = useMemo(() => {
    if (!unixValue.trim() || Number.isNaN(Number(unixValue))) return null;
    const ms = unixUnit === 'seconds' ? Number(unixValue) * 1000 : Number(unixValue);
    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? null : date;
  }, [unixValue, unixUnit]);

  const parsedDate = useMemo(() => {
    if (!dateTimeValue) return null;
    const date = new Date(dateTimeValue);
    return Number.isNaN(date.getTime()) ? null : date;
  }, [dateTimeValue]);

  return (
    <ToolPanel icon={Clock} title="Timestamp Converter" description="Converta entre Unix Timestamp e datas legíveis, em tempo real.">
      <div className="space-y-8">
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-2 flex-1 min-w-[180px]">
              <label className={labelClass}>Unix Timestamp</label>
              <input
                type="text"
                inputMode="numeric"
                value={unixValue}
                onChange={(event) => setUnixValue(event.target.value.trim())}
                placeholder="1700000000"
                className={inputClass}
              />
            </div>

            <div className="flex bg-black/30 p-1 rounded-lg border border-white/10">
              {(['seconds', 'milliseconds'] as const).map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => setUnixUnit(unit)}
                  className={`px-3 py-2 rounded-md text-[11px] font-bold uppercase transition ${
                    unixUnit === unit ? 'bg-violet-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {unit === 'seconds' ? 'Segundos' : 'Milissegundos'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setUnixValue(String(unixUnit === 'seconds' ? Math.floor(Date.now() / 1000) : Date.now()))}
              className={buttonGhostClass}
            >
              Agora
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <OutputRow label="UTC" value={unixDate ? unixDate.toUTCString() : ''} />
            <OutputRow label="Horário local" value={unixDate ? unixDate.toLocaleString('pt-BR', { timeZoneName: 'short' }) : ''} />
            <OutputRow label="ISO 8601" value={unixDate ? unixDate.toISOString() : ''} />
          </div>
        </section>

        <section className="space-y-3 border-t border-white/10 pt-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-2 flex-1 min-w-[220px]">
              <label className={labelClass}>Data e hora (local)</label>
              <input
                type="datetime-local"
                value={dateTimeValue}
                onChange={(event) => setDateTimeValue(event.target.value)}
                step={1}
                className={inputClass}
              />
            </div>

            <button type="button" onClick={() => setDateTimeValue(toLocalDateTimeInputValue(new Date()))} className={buttonGhostClass}>
              Agora
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <OutputRow label="Unix (segundos)" value={parsedDate ? String(Math.floor(parsedDate.getTime() / 1000)) : ''} />
            <OutputRow label="Unix (milissegundos)" value={parsedDate ? String(parsedDate.getTime()) : ''} />
            <OutputRow label="ISO 8601" value={parsedDate ? parsedDate.toISOString() : ''} />
          </div>
        </section>
      </div>
    </ToolPanel>
  );
}
