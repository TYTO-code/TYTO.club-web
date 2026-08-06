import { useState } from 'react';
import { Binary, Trash2 } from 'lucide-react';
import { ToolPanel, CopyButton, inputClass, labelClass, buttonPrimaryClass, buttonGhostClass, ErrorBanner } from './DevToolsUI';

function encodeBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return btoa(binary);
}

function decodeBase64(value: string): string {
  const binary = atob(value.trim());
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

export default function Base64Tool() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleEncode = () => {
    setError(null);
    setOutput(encodeBase64(input));
  };

  const handleDecode = () => {
    try {
      setOutput(decodeBase64(input));
      setError(null);
    } catch {
      setError('Entrada não é um Base64 válido.');
      setOutput('');
    }
  };

  const handleClear = () => {
    setInput('');
    setOutput('');
    setError(null);
  };

  return (
    <ToolPanel icon={Binary} title="Base64 Encoder / Decoder" description="Codifique ou decodifique texto em Base64.">
      <div className="space-y-4">
        <div className="space-y-2">
          <label className={labelClass}>Entrada</label>
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            rows={6}
            spellCheck={false}
            placeholder="Digite um texto ou cole um Base64..."
            className={`${inputClass} resize-y`}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleEncode} disabled={!input} className={buttonPrimaryClass}>
            Codificar para Base64
          </button>
          <button type="button" onClick={handleDecode} disabled={!input} className={buttonPrimaryClass}>
            Decodificar Base64
          </button>
          <button type="button" onClick={handleClear} disabled={!input && !output} className={buttonGhostClass}>
            <Trash2 className="h-3.5 w-3.5" /> Limpar
          </button>
        </div>

        {error && <ErrorBanner message={error} />}

        {output && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className={labelClass}>Resultado</label>
              <CopyButton getText={() => output} />
            </div>
            <pre className="w-full max-h-72 overflow-auto rounded-lg border border-white/10 bg-black/40 p-3 text-xs font-mono text-emerald-300 whitespace-pre-wrap break-all">
              {output}
            </pre>
          </div>
        )}
      </div>
    </ToolPanel>
  );
}
