import { useEffect, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Check, Copy, Save, Star } from 'lucide-react';
import { saveItem, registerRecentTool, toggleFavorite, useResearchLab } from '../../hooks/useResearchLab';
import type { SavedItemType } from '../../types/researchLab';

export const inputClass =
  'w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-slate-100 outline-none transition-colors focus:border-violet-500/60 placeholder-slate-600';

export const labelClass = 'text-[10px] font-bold uppercase tracking-widest text-slate-400';

export const buttonPrimaryClass =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-violet-500 to-fuchsia-600 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50';

export const buttonGhostClass =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-300 transition-colors hover:border-violet-500/40 hover:text-violet-300 disabled:cursor-not-allowed disabled:opacity-40';

export const buttonDangerClass =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-rose-300 transition-colors hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-40';

export const cardClass = 'rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6';

interface SectionCardProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function SectionCard({ icon: Icon, title, description, action, children, className = '' }: SectionCardProps) {
  return (
    <div className={`${cardClass} ${className}`}>
      <div className="flex items-start justify-between gap-4 mb-5">
        <div className="flex items-center gap-3 min-w-0">
          {Icon && (
            <div className="p-2 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-300 shrink-0">
              <Icon className="h-4 w-4" />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-sm font-black uppercase tracking-wider text-white truncate">{title}</h2>
            {description && <p className="text-xs text-slate-400 mt-0.5">{description}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

interface StatTileProps {
  label: string;
  value: string;
  hint?: string;
  tone?: 'violet' | 'emerald' | 'rose' | 'amber' | 'slate';
}

const TONE_CLASSES: Record<NonNullable<StatTileProps['tone']>, string> = {
  violet: 'text-violet-300',
  emerald: 'text-emerald-400',
  rose: 'text-rose-400',
  amber: 'text-amber-400',
  slate: 'text-slate-200',
};

export function StatTile({ label, value, hint, tone = 'slate' }: StatTileProps) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/30 p-4">
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}</p>
      <p className={`text-xl font-black mt-1.5 ${TONE_CLASSES[tone]}`}>{value}</p>
      {hint && <p className="text-[10px] text-slate-500 mt-1">{hint}</p>}
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="py-10 text-center text-xs font-mono uppercase tracking-widest text-slate-600 border border-dashed border-white/10 rounded-xl">
      {message}
    </div>
  );
}

export function ComingSoon({ name }: { name: string }) {
  return (
    <div className="py-14 text-center border border-dashed border-white/10 rounded-xl">
      <p className="text-sm font-bold text-slate-300">{name}</p>
      <p className="text-xs text-slate-500 mt-2 uppercase tracking-widest">Em breve nesta primeira versão do Research Lab</p>
    </div>
  );
}

interface ResultPanelProps {
  formula?: string;
  results: { label: string; value: string; unit?: string }[];
  save?: {
    toolId: string;
    toolName: string;
    type: SavedItemType;
    title: string;
    payload: unknown;
  };
}

export function ResultPanel({ formula, results, save }: ResultPanelProps) {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleCopy = async () => {
    const text = results.map((r) => `${r.label}: ${r.value}${r.unit ? ` ${r.unit}` : ''}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard indisponível: ignora silenciosamente
    }
  };

  const handleSave = () => {
    if (!save) return;
    saveItem({
      toolId: save.toolId,
      toolName: save.toolName,
      type: save.type,
      title: save.title,
      summary: results.map((r) => `${r.label}: ${r.value}${r.unit ? ` ${r.unit}` : ''}`).join(' · '),
      payload: save.payload,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  return (
    <div className="rounded-xl border border-violet-500/20 bg-violet-950/20 p-4 space-y-3">
      {formula && (
        <p className="text-[11px] font-mono text-violet-300 bg-black/30 rounded-lg px-3 py-2 border border-white/5 overflow-x-auto">
          {formula}
        </p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {results.map((result, idx) => (
          <div key={idx} className="flex items-center justify-between gap-3 rounded-lg bg-black/20 px-3 py-2 text-sm">
            <span className="text-slate-400 text-xs">{result.label}</span>
            <span className="font-bold text-white font-mono">
              {result.value}
              {result.unit ? <span className="text-slate-500 ml-1">{result.unit}</span> : null}
            </span>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 pt-1">
        <button type="button" onClick={handleCopy} className={buttonGhostClass}>
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copiado' : 'Copiar resultado'}
        </button>
        {save && (
          <button type="button" onClick={handleSave} className={buttonGhostClass}>
            {saved ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Save className="w-3.5 h-3.5" />}
            {saved ? 'Salvo em Meu Laboratório' : 'Salvar no Laboratório'}
          </button>
        )}
      </div>
    </div>
  );
}

interface ToolHeaderProps {
  toolId: string;
  name: string;
  description: string;
}

export function ToolHeader({ toolId, name, description }: ToolHeaderProps) {
  const data = useResearchLab();
  const isFavorite = data.favorites.includes(toolId);

  useEffect(() => {
    registerRecentTool(toolId);
  }, [toolId]);

  return (
    <div className="flex items-start justify-between gap-3 mb-5">
      <div>
        <h2 className="text-lg font-black text-white">{name}</h2>
        <p className="text-xs text-slate-400 mt-1">{description}</p>
      </div>
      <button
        type="button"
        onClick={() => toggleFavorite(toolId)}
        title={isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
        className={`p-2 rounded-lg border transition-colors shrink-0 ${
          isFavorite ? 'border-amber-500/40 bg-amber-500/10 text-amber-400' : 'border-white/10 text-slate-500 hover:text-amber-300 hover:border-amber-500/30'
        }`}
      >
        <Star className="w-4 h-4" fill={isFavorite ? 'currentColor' : 'none'} />
      </button>
    </div>
  );
}

export function formatNumber(value: number, digits = 6): string {
  if (!Number.isFinite(value)) return String(value);
  if (Math.abs(value) >= 1e6 || (Math.abs(value) < 1e-4 && value !== 0)) return value.toExponential(4);
  return Number(value.toFixed(digits)).toString();
}
