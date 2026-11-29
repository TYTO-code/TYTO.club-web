import { useState } from 'react';
import type { TranslationType } from '../../config/locales';
import { applyClickUpImport, previewClickUpImport } from '../../services/gerenteService';
import type { ClickUpImportPreview } from '../../types/gerente';
import ClickUpTasks from './ClickUpTasks';
import { availableMembers, initialChoices, isChoosable, toLinks, type ImportChoices } from '../../utils/clickupImport';

type G = TranslationType['gerente'];

const STATUS_COLOR: Record<ClickUpImportPreview['pessoas'][number]['status'], string> = {
  vinculado: 'text-emerald-300',
  sugerido: 'text-violet-300',
  ambiguo: 'text-amber-300',
  em_uso: 'text-slate-500',
  sem_correspondencia: 'text-slate-400',
};

/**
 * Importar o ClickUp do projeto colando um link (`/gerente`, só para quem pode editar o ID).
 * A TYTO.club-API lê o link e o ClickUp, sugere vínculos por e-mail e, ao aplicar, recalcula e
 * confere tudo; aqui só se escolhe o que confirmar.
 */
export default function ClickUpImport({
  projectId,
  g,
  onDone,
  onCancel,
}: {
  projectId: string;
  g: G;
  onDone: () => Promise<void>;
  onCancel: () => void;
}) {
  const [url, setUrl] = useState('');
  // Token do ClickUp só deste projeto (opcional, admin): o token pessoal enxerga um workspace só.
  // Fica só neste estado; a API grava cifrado e nunca devolve.
  const [showToken, setShowToken] = useState(false);
  const [token, setToken] = useState('');
  const [preview, setPreview] = useState<ClickUpImportPreview | null>(null);
  const [choices, setChoices] = useState<ImportChoices>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Resultado da conexão do ClickUp feita pela API ao aplicar; fica na tela até fechar.
  const [result, setResult] = useState<string | null>(null);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const loadPreview = () =>
    run(async () => {
      const data = await previewClickUpImport(projectId, url.trim(), token.trim() || undefined);
      setPreview(data);
      setChoices(initialChoices(data));
    });

  const links = preview ? toLinks(preview, choices) : [];
  const inputId = `clickup-import-${projectId}`;
  const tokenId = `clickup-import-token-${projectId}`;

  return (
    <div className="space-y-3 border border-violet-500/30 bg-violet-500/[0.04] p-3">
      <p className="text-[10px] font-black uppercase tracking-widest text-violet-300">{g.importTitle}</p>
      <p className="text-[11px] text-slate-400">{g.importHint}</p>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void loadPreview();
        }}
      >
        <label htmlFor={inputId} className="sr-only">{g.importTitle}</label>
        <input
          id={inputId}
          type="url"
          value={url}
          onChange={(e) => {
            setUrl(e.target.value);
            setPreview(null);
          }}
          placeholder={g.importPlaceholder}
          maxLength={500}
          autoComplete="off"
          className="min-w-0 flex-1 basis-48 bg-black/40 border border-white/10 focus:border-violet-500/60 px-3 py-2 text-xs text-white font-mono outline-none"
        />
        <button
          type="submit"
          disabled={busy || !url.trim()}
          className="border border-violet-500/50 bg-violet-500/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-violet-100 hover:bg-violet-500/20 disabled:opacity-50"
        >
          {g.importPreview}
        </button>
        <div className="basis-full space-y-1">
          {!showToken ? (
            <button
              type="button"
              onClick={() => setShowToken(true)}
              className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-violet-300"
            >
              {g.importTokenToggle}
            </button>
          ) : (
            <>
              <label htmlFor={tokenId} className="block text-[10px] font-black uppercase tracking-widest text-slate-400">
                {g.importTokenLabel}
              </label>
              <input
                id={tokenId}
                type="password"
                value={token}
                onChange={(e) => {
                  setToken(e.target.value);
                  setPreview(null);
                }}
                maxLength={200}
                autoComplete="off"
                spellCheck={false}
                className="w-full bg-black/40 border border-white/10 focus:border-violet-500/60 px-3 py-2 text-xs text-white font-mono outline-none"
              />
              <p className="text-[10px] text-slate-500">{g.importTokenHint}</p>
            </>
          )}
        </div>
      </form>

      {preview && (
        <div className="space-y-3">
          <div className="text-xs text-slate-300 space-y-1 break-all">
            <p>
              <span className="text-slate-500">{g.clickupKinds[preview.ref.kind]}:</span>{' '}
              <span className="font-mono text-white">{preview.ref.id}</span>
              {preview.ref.nome && <span className="text-slate-400"> · {preview.ref.nome}</span>}
            </p>
            <p className="text-[10px] text-slate-500">
              {g.importLevels}:{' '}
              {(['workspace', 'space', 'folder', 'list'] as const)
                .map((k) => {
                  const id = preview.ref.niveis[`${k}Id` as const];
                  return id ? `${g.clickupKinds[k]} ${id}` : null;
                })
                .filter(Boolean)
                .join(' › ')}
            </p>
          </div>

          {preview.avisos.map((a) => (
            <p key={a} className="text-[11px] text-amber-300">{a}</p>
          ))}

          <div className="space-y-2">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{g.importPeople}</p>
            {preview.pessoas.length === 0 ? (
              <p className="text-[11px] text-slate-500">{g.importNoPeople}</p>
            ) : (
              <>
                <p className="text-[11px] text-slate-500">{g.importPeopleHint}</p>
                <ul className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                  {preview.pessoas.map((p) => (
                    <li key={p.clickupUserId} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      <span className="min-w-0 flex-1 basis-40 text-white break-all">
                        {p.username ?? p.clickupUserId}
                        {p.email && <span className="text-slate-500"> · {p.email}</span>}
                      </span>
                      <span className={`text-[10px] uppercase tracking-widest ${STATUS_COLOR[p.status]}`}>
                        {g.importStatus[p.status]}
                        {p.motivo && <span className="normal-case tracking-normal text-slate-500"> ({g.importMotivo[p.motivo]})</span>}
                      </span>
                      {isChoosable(p.status) ? (
                        <select
                          aria-label={`${g.importPeople}: ${p.username ?? p.clickupUserId}`}
                          value={choices[p.clickupUserId] ?? ''}
                          onChange={(e) => setChoices((c) => ({ ...c, [p.clickupUserId]: e.target.value }))}
                          className="max-w-full bg-black/40 border border-white/10 focus:border-violet-500/60 px-2 py-1 text-xs text-white outline-none"
                        >
                          <option value="">{g.importChoose}</option>
                          {availableMembers(preview, choices, p.clickupUserId).map((m) => (
                            <option key={m.uid} value={m.uid}>{m.nome}</option>
                          ))}
                        </select>
                      ) : (
                        p.nome && <span className="text-slate-400">→ {p.nome}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <p className="text-[11px] text-slate-400">{g.importWillSave.replace('{n}', String(links.length))}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {preview && !result && (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                const applied = await applyClickUpImport(projectId, url.trim(), links, token.trim() || undefined);
                if (applied.conexao?.mensagem) {
                  setResult(applied.conexao.mensagem);
                  return;
                }
                await onDone();
              })
            }
            className="border border-emerald-500/50 bg-emerald-500/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-emerald-100 hover:bg-emerald-500/20 disabled:opacity-50"
          >
            {g.importApply}
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-white disabled:opacity-50"
        >
          {g.cancel}
        </button>
      </div>
      {result && (
        <div className="space-y-2">
          <p role="status" className="text-xs text-emerald-300">{g.importApplied} {result}</p>
          <ClickUpTasks projectId={projectId} g={g} />
          <button
            type="button"
            onClick={() => void onDone()}
            className="border border-violet-500/50 bg-violet-500/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-violet-100 hover:bg-violet-500/20"
          >
            {g.importDone}
          </button>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
    </div>
  );
}
