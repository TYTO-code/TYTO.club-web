import { useCallback, useEffect, useState } from 'react';
import type { TranslationType } from '../../config/locales';
import {
  getClickUpAccounts,
  removeClickUpAccount,
  startClickUpAccountAuthorization,
} from '../../services/gerenteService';
import type { ClickUpAccountsOverview } from '../../types/gerente';
import { readClickUpRedirect, withoutClickUpRedirect } from '../../utils/clickupAccounts';
import { formatDate } from '../../utils/gerente';

type G = TranslationType['gerente'];

/**
 * Admin: conecta a conta do ClickUp por OAuth. Na tela do ClickUp, o dono marca os workspaces que
 * libera; depois disso, colar o link de qualquer um deles em "Importar pelo link" já conecta o
 * projeto. O token fica só na API; aqui aparecem a conta e os workspaces.
 */
export default function ClickUpAccounts({ g, onAuthorized }: { g: G; onAuthorized: () => Promise<void> }) {
  const [data, setData] = useState<ClickUpAccountsOverview | null>(null);
  const [busy, setBusy] = useState(false);
  // Resultado do callback OAuth deixado na URL, lido uma vez ao montar.
  const [redirect] = useState(() => readClickUpRedirect(window.location.search));
  const [error, setError] = useState<string | null>(null);

  const notice = !redirect
    ? null
    : redirect.status === 'authorized'
      ? { ok: true, text: g.accountsAuthorized.replace('{n}', String(redirect.workspaces)) }
      : redirect.status === 'connected'
        ? { ok: true, text: g.accountsProjectConnected }
        : { ok: false, text: redirect.message ?? g.accountsFailed };

  const load = useCallback(async () => {
    try {
      setData(await getClickUpAccounts());
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    if (redirect) {
      window.history.replaceState(null, '', window.location.pathname + withoutClickUpRedirect(window.location.search) + window.location.hash);
      if (redirect.status !== 'error') void onAuthorized();
    }
    let active = true;
    getClickUpAccounts()
      .then((d) => active && setData(d))
      .catch((e: Error) => active && setError(e.message));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const connect = async () => {
    setBusy(true);
    setError(null);
    try {
      window.location.assign(await startClickUpAccountAuthorization());
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    setBusy(true);
    setError(null);
    try {
      await removeClickUpAccount(id);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const contas = data?.contas ?? [];

  return (
    <div className="space-y-3 border border-cyan-500/30 bg-cyan-500/[0.04] p-3 mb-4">
      <p className="text-[10px] font-black uppercase tracking-widest text-cyan-300">{g.accountsTitle}</p>
      <p className="text-[11px] text-slate-400">{g.accountsHint}</p>

      {notice && (
        <p role="status" className={`text-xs ${notice.ok ? 'text-emerald-300' : 'text-rose-300'}`}>{notice.text}</p>
      )}

      {data && !data.configurado && <p className="text-[11px] text-amber-300">{g.accountsNotConfigured}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy || (data !== null && !data.configurado)}
          onClick={() => void connect()}
          className="border border-cyan-500/50 bg-cyan-500/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-cyan-100 hover:bg-cyan-500/20 disabled:opacity-50"
        >
          {contas.length > 0 ? g.accountsConnectAnother : g.accountsConnect}
        </button>
      </div>

      {data && contas.length === 0 && <p className="text-[11px] text-slate-500">{g.accountsEmpty}</p>}

      {contas.length > 0 && (
        <ul className="space-y-2">
          {contas.map((conta) => (
            <li key={conta.id} className="border border-white/10 bg-white/[0.03] p-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-white font-bold break-words">{conta.username ?? conta.id}</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void remove(conta.id)}
                  className="text-[10px] uppercase tracking-widest text-slate-400 hover:text-rose-300 disabled:opacity-50"
                >
                  {g.accountsRemove}
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                {g.accountsBy
                  .replace('{name}', conta.authorizedByName ?? '—')
                  .replace('{date}', formatDate(conta.authorizedAt))}
              </p>
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {conta.workspaces.map((w) => (
                  <li key={w.id} className="border border-cyan-500/30 px-1.5 py-0.5 text-[10px] text-cyan-200 break-all">
                    {w.name || w.id} <span className="text-slate-500">{w.id}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
      {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
    </div>
  );
}
