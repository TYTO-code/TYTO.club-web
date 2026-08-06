import { useState } from 'react';
import { Fingerprint, RefreshCw, Copy, Check } from 'lucide-react';
import { ToolPanel, CopyButton, labelClass, buttonPrimaryClass } from './DevToolsUI';
import { copyToClipboard } from '../../utils/devtools/browser';

const QUANTITY_OPTIONS = [1, 5, 10, 50, 100];

function generateUuidV4(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

function UuidRow({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyToClipboard(value);
    if (!ok) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-black/30 px-3 py-2">
      <code className="text-xs font-mono text-slate-200 truncate">{value}</code>
      <button
        type="button"
        onClick={handleCopy}
        aria-label="Copiar UUID"
        className="shrink-0 rounded-md p-1.5 text-slate-500 transition-colors hover:bg-white/5 hover:text-violet-300"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}

export default function UuidGeneratorTool() {
  const [quantity, setQuantity] = useState(5);
  const [removeHyphens, setRemoveHyphens] = useState(false);
  const [uuids, setUuids] = useState<string[]>(() => Array.from({ length: 5 }, generateUuidV4));

  const handleGenerate = () => {
    setUuids(Array.from({ length: quantity }, generateUuidV4));
  };

  const formattedUuids = uuids.map((uuid) => (removeHyphens ? uuid.replace(/-/g, '') : uuid));

  return (
    <ToolPanel icon={Fingerprint} title="UUID Generator" description="Gere identificadores únicos (UUID v4) para testes e mocks.">
      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-2">
            <label className={labelClass}>Quantidade</label>
            <div className="flex gap-1.5 flex-wrap">
              {QUANTITY_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setQuantity(option)}
                  className={`px-3 py-2 rounded-lg text-xs font-bold transition-all border ${
                    quantity === option
                      ? 'bg-violet-500/20 text-violet-300 border-violet-500/40'
                      : 'bg-white/5 text-slate-400 border-white/10 hover:border-white/20'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300 pb-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={removeHyphens}
              onChange={(event) => setRemoveHyphens(event.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-black/40 accent-violet-500"
            />
            Remover hífens
          </label>

          <button type="button" onClick={handleGenerate} className={`${buttonPrimaryClass} ml-auto`}>
            <RefreshCw className="h-3.5 w-3.5" /> Gerar novamente
          </button>
        </div>

        <div className="flex items-center justify-between">
          <label className={labelClass}>{formattedUuids.length} UUID(s) gerado(s)</label>
          <CopyButton getText={() => formattedUuids.join('\n')} label="Copiar todos" />
        </div>

        <div className="max-h-96 overflow-auto space-y-2 pr-1">
          {formattedUuids.map((uuid, index) => (
            <UuidRow key={`${uuid}-${index}`} value={uuid} />
          ))}
        </div>
      </div>
    </ToolPanel>
  );
}
