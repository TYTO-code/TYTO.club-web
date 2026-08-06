import { useState } from 'react';
import { FileJson, Wand2, Trash2 } from 'lucide-react';
import {
  ToolPanel,
  CopyButton,
  inputClass,
  labelClass,
  buttonPrimaryClass,
  buttonGhostClass,
  ErrorBanner,
} from './DevToolsUI';
import { highlightJson } from '../../utils/devtools/jsonHighlight';

interface JsonError {
  message: string;
  line?: number;
  column?: number;
}

function parseJsonError(input: string, error: unknown): JsonError {
  const message = error instanceof Error ? error.message : 'JSON inválido.';
  const match = message.match(/position (\d+)/);

  if (!match) {
    return { message };
  }

  const position = Number(match[1]);
  const upToError = input.slice(0, position);
  const lines = upToError.split('\n');

  return {
    message,
    line: lines.length,
    column: lines[lines.length - 1].length + 1,
  };
}

export default function JsonFormatterTool() {
  const [input, setInput] = useState('');
  const [formatted, setFormatted] = useState('');
  const [error, setError] = useState<JsonError | null>(null);

  const validate = (value: string) => {
    if (!value.trim()) {
      setError(null);
      return;
    }

    try {
      JSON.parse(value);
      setError(null);
    } catch (parseError) {
      setError(parseJsonError(value, parseError));
    }
  };

  const handleChange = (value: string) => {
    setInput(value);
    setFormatted('');
    validate(value);
  };

  const handleFormat = () => {
    if (!input.trim()) return;

    try {
      const parsed = JSON.parse(input);
      setFormatted(JSON.stringify(parsed, null, 2));
      setError(null);
    } catch (parseError) {
      setError(parseJsonError(input, parseError));
      setFormatted('');
    }
  };

  const handleClear = () => {
    setInput('');
    setFormatted('');
    setError(null);
  };

  return (
    <ToolPanel
      icon={FileJson}
      title="JSON Formatter & Validator"
      description="Formate, valide e visualize JSON com destaque de sintaxe."
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className={labelClass}>Entrada</label>
            <div className="flex gap-2">
              <button type="button" onClick={handleFormat} disabled={!input.trim()} className={buttonPrimaryClass}>
                <Wand2 className="h-3.5 w-3.5" /> Formatar
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={!input && !formatted}
                className={buttonGhostClass}
              >
                <Trash2 className="h-3.5 w-3.5" /> Limpar
              </button>
            </div>
          </div>
          <textarea
            value={input}
            onChange={(event) => handleChange(event.target.value)}
            rows={10}
            spellCheck={false}
            placeholder='{"exemplo": true, "aninhado": {"chave": [1, 2, 3]}}'
            className={`${inputClass} resize-y`}
          />
        </div>

        {error && (
          <ErrorBanner
            message={
              error.line !== undefined
                ? `Erro na linha ${error.line}, coluna ${error.column}: ${error.message}`
                : error.message
            }
          />
        )}

        {formatted && !error && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className={labelClass}>Resultado formatado</label>
              <CopyButton getText={() => formatted} />
            </div>
            <pre
              className="w-full max-h-96 overflow-auto rounded-lg border border-white/10 bg-black/40 p-3 text-xs font-mono leading-relaxed whitespace-pre-wrap break-all"
              // Conteúdo é escapado em highlightJson antes de virar HTML — sem risco de XSS.
              dangerouslySetInnerHTML={{ __html: highlightJson(formatted) }}
            />
          </div>
        )}
      </div>
    </ToolPanel>
  );
}
