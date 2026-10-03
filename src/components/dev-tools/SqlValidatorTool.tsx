import { useState } from 'react';
import { Database, Wand2, ShieldCheck, Trash2 } from 'lucide-react';
import { Parser } from 'node-sql-parser';
import { format as formatSql } from 'sql-formatter';
import {
  ToolPanel,
  CopyButton,
  inputClass,
  labelClass,
  buttonPrimaryClass,
  buttonGhostClass,
  ErrorBanner,
  SuccessBanner,
} from './DevToolsUI';

const DIALECTS = [
  { value: 'mysql', label: 'MySQL' },
  { value: 'postgresql', label: 'PostgreSQL' },
  { value: 'sqlite', label: 'SQLite' },
  { value: 'mariadb', label: 'MariaDB' },
  { value: 'bigquery', label: 'BigQuery' },
  { value: 'transactsql', label: 'Transact-SQL (SQL Server)' },
] as const;

type Dialect = (typeof DIALECTS)[number]['value'];

const parser = new Parser();

interface SqlError {
  message: string;
  line?: number;
  column?: number;
}

function toSqlError(error: unknown): SqlError {
  if (error && typeof error === 'object' && 'location' in error) {
    const location = (error as { location?: { start?: { line: number; column: number } } }).location;
    const message = error instanceof Error ? error.message : 'SQL inválido.';
    if (location?.start) {
      return { message, line: location.start.line, column: location.start.column };
    }
  }
  return { message: error instanceof Error ? error.message : 'SQL inválido.' };
}

export default function SqlValidatorTool() {
  const [input, setInput] = useState('');
  const [dialect, setDialect] = useState<Dialect>('postgresql');
  const [formatted, setFormatted] = useState('');
  const [error, setError] = useState<SqlError | null>(null);
  const [validMessage, setValidMessage] = useState<string | null>(null);

  const resetOutputs = () => {
    setFormatted('');
    setError(null);
    setValidMessage(null);
  };

  const handleChange = (value: string) => {
    setInput(value);
    resetOutputs();
  };

  const handleValidate = () => {
    if (!input.trim()) return;

    try {
      const ast = parser.astify(input, { database: dialect });
      const statementCount = Array.isArray(ast) ? ast.length : 1;
      setError(null);
      setFormatted('');
      setValidMessage(
        `SQL válido para ${DIALECTS.find((d) => d.value === dialect)?.label} - ${statementCount} instrução${statementCount === 1 ? '' : 'ões'} encontrada${statementCount === 1 ? '' : 's'}.`
      );
    } catch (parseError) {
      setValidMessage(null);
      setFormatted('');
      setError(toSqlError(parseError));
    }
  };

  const handleFormat = () => {
    if (!input.trim()) return;

    try {
      parser.astify(input, { database: dialect });
      setError(null);
      setValidMessage(null);
      setFormatted(formatSql(input, { language: dialect }));
    } catch (parseError) {
      setValidMessage(null);
      setFormatted('');
      setError(toSqlError(parseError));
    }
  };

  const handleClear = () => {
    setInput('');
    resetOutputs();
  };

  return (
    <ToolPanel
      icon={Database}
      title="SQL Validator"
      description="Valide a sintaxe e formate consultas SQL em diferentes dialetos."
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className={labelClass}>Entrada</label>
            <select
              value={dialect}
              onChange={(event) => {
                setDialect(event.target.value as Dialect);
                resetOutputs();
              }}
              className="rounded-lg border border-white/10 bg-black/40 px-3 py-1.5 text-xs font-mono text-slate-100 outline-none focus:border-violet-500/60"
            >
              {DIALECTS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
          <textarea
            value={input}
            onChange={(event) => handleChange(event.target.value)}
            rows={10}
            spellCheck={false}
            placeholder={'SELECT id, name FROM users WHERE active = true;'}
            className={`${inputClass} resize-y`}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleValidate} disabled={!input.trim()} className={buttonPrimaryClass}>
            <ShieldCheck className="h-3.5 w-3.5" /> Validar
          </button>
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

        {error && (
          <ErrorBanner
            message={
              error.line !== undefined
                ? `Erro na linha ${error.line}, coluna ${error.column}: ${error.message}`
                : error.message
            }
          />
        )}

        {validMessage && <SuccessBanner message={validMessage} />}

        {formatted && !error && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className={labelClass}>SQL formatado</label>
              <CopyButton getText={() => formatted} />
            </div>
            <pre className="w-full max-h-96 overflow-auto rounded-lg border border-white/10 bg-black/40 p-3 text-xs font-mono leading-relaxed text-emerald-300 whitespace-pre">
              {formatted}
            </pre>
          </div>
        )}
      </div>
    </ToolPanel>
  );
}
