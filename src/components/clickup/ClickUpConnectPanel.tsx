import { useEffect, useState } from "react";
import { ExternalLink, Link2, Loader2, Unlink } from "lucide-react";
import {
  connectClickUp,
  disconnectClickUp,
  getClickUpSuggestion,
  startClickUpOAuth,
  type ClickUpConnectSuggestion,
} from "../../services/clickupService";
import { connectTarget, prefillFromSuggestion, suggestionNotice } from "../../utils/clickupConnect";
import { useAlertModal } from "../AlertModalProvider";

interface Props {
  projectId: string;
  connected: boolean;
  listId?: string;
  /** Nível conectado (pasta, space ou workspace quando a importação do /gerente conectou mais que uma lista). */
  scopeKind?: string;
  workspaceId?: string;
}

const inputClass =
  "w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:border-cyan-500/60 outline-none";

interface OAuthRedirectResult {
  ok: boolean;
  message?: string;
}

/** Lê e limpa `?clickup=connected|error&...` deixado pelo redirect do callback OAuth (`docs/CLICKUP_MISSOES.md`). */
function useOAuthRedirectResult(onResult: (result: OAuthRedirectResult) => void) {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get("clickup");
    if (!status) return;

    if (status === "connected") {
      onResult({ ok: true });
    } else if (status === "error") {
      onResult({ ok: false, message: params.get("message") ?? undefined });
    }

    params.delete("clickup");
    params.delete("projectId");
    params.delete("message");
    const query = params.toString();
    window.history.replaceState(null, "", window.location.pathname + (query ? `?${query}` : ""));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/**
 * Conexão do projeto com o ClickUp (só líder). Dois jeitos de chegar ao token — os dois caem na
 * mesma API por baixo, nunca expõem o token ao navegador:
 * - **OAuth** (recomendado): o líder aprova numa tela do próprio ClickUp, sem ver nem colar nada.
 * - **Manual** (alternativa, ex.: antes de configurar o app OAuth): cola um Token Pessoal (`pk_…`).
 */
const SCOPE_LABEL: Record<string, string> = { list: "lista", folder: "pasta", space: "space", workspace: "workspace" };

export default function ClickUpConnectPanel({ projectId, connected, listId, scopeKind, workspaceId }: Props) {
  const { showAlert, showConfirm } = useAlertModal();
  const [editing, setEditing] = useState(!connected);
  const [manualMode, setManualMode] = useState(false);
  const [token, setToken] = useState("");
  const [list, setList] = useState(listId ?? "");
  const [workspace, setWorkspace] = useState(workspaceId ?? "");
  const [busy, setBusy] = useState(false);
  const [suggestion, setSuggestion] = useState<ClickUpConnectSuggestion | null>(null);

  // O ID cadastrado no /gerente pré-preenche a conexão (só enquanto não conectado). Se a consulta
  // falhar, o formulário segue como sempre.
  useEffect(() => {
    if (connected) return;
    let active = true;
    getClickUpSuggestion(projectId)
      .then((found) => {
        if (!active || !found) return;
        setSuggestion(found);
        const filled = prefillFromSuggestion({ list: "", workspace: "" }, found);
        setList((current) => current.trim() ? current : filled.list);
        setWorkspace((current) => current.trim() ? current : filled.workspace);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [projectId, connected]);

  useOAuthRedirectResult((result: OAuthRedirectResult) => {
    if (result.ok) {
      showAlert("Projeto conectado ao ClickUp. Todas as tasks do nível do link ficam disponíveis para as missões.", { type: "success" });
      setEditing(false);
    } else {
      showAlert(result.message || "Não foi possível concluir a conexão com o ClickUp.", { type: "error" });
    }
  });

  async function connectWithOAuth() {
    if (!list.trim()) {
      showAlert("Cole o link do ClickUp do projeto (ou o ID da lista) antes de conectar.", { type: "warning" });
      return;
    }
    setBusy(true);
    try {
      const { authorizeUrl } = await startClickUpOAuth(projectId, {
        ...connectTarget(list),
        ...(workspace.trim() ? { workspaceId: workspace.trim() } : {}),
      });
      // Navegação de página de verdade — precisa ser o navegador indo até o ClickUp, não um fetch.
      window.location.href = authorizeUrl;
    } catch (error) {
      showAlert(error instanceof Error ? error.message : "Erro ao iniciar a conexão com o ClickUp.", { type: "error" });
      setBusy(false);
    }
  }

  async function connectManually(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await connectClickUp(projectId, {
        token: token.trim(),
        ...connectTarget(list),
        ...(workspace.trim() ? { workspaceId: workspace.trim() } : {}),
      });
      setToken("");
      setEditing(false);
      showAlert("Projeto conectado ao ClickUp. Todas as tasks do nível do link ficam disponíveis para as missões.", { type: "success" });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : "Erro ao conectar.", { type: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    const confirmed = await showConfirm("Desconectar o projeto do ClickUp? O webhook do projeto será removido.", {
      tone: "danger",
    });
    if (!confirmed) return;

    setBusy(true);
    try {
      await disconnectClickUp(projectId);
      setEditing(true);
    } catch (error) {
      showAlert(error instanceof Error ? error.message : "Erro ao desconectar.", { type: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="p-6 cmd-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xs font-mono uppercase tracking-widest text-white flex items-center gap-2">
          <Link2 className="w-4 h-4 text-cyan-400" aria-hidden="true" /> Integração com o ClickUp
        </h3>
        {connected && !editing && (
          <span className="text-[10px] font-mono text-emerald-400">✓ conectado · {SCOPE_LABEL[scopeKind ?? "list"] ?? "lista"}{listId ? ` ${listId}` : ""}</span>
        )}
      </div>

      {connected && !editing ? (
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="px-3 py-1.5 text-xs font-bold rounded-lg border border-white/10 text-slate-300 hover:text-white"
          >
            Trocar token ou link
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void disconnect()}
            className="px-3 py-1.5 text-xs font-bold rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 flex items-center gap-1.5 disabled:opacity-50"
          >
            <Unlink className="w-3.5 h-3.5" aria-hidden="true" /> Desconectar
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {suggestion && !connected && (
            <p className="text-[11px] text-cyan-200 border border-cyan-500/30 bg-cyan-500/[0.06] px-3 py-2">
              {suggestionNotice(suggestion)}
            </p>
          )}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <label className="block">
              <span className="text-[10px] uppercase font-bold text-slate-400">Link do ClickUp ou ID da lista</span>
              <input
                required
                value={list}
                placeholder="https://app.clickup.com/…"
                onChange={(event) => setList(event.target.value)}
                disabled={busy}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="text-[10px] uppercase font-bold text-slate-400">ID do Workspace (opcional)</span>
              <input
                value={workspace}
                onChange={(event) => setWorkspace(event.target.value)}
                disabled={busy}
                className={inputClass}
              />
            </label>
          </div>

          {!manualMode ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void connectWithOAuth()}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white flex items-center gap-2 disabled:opacity-50"
                >
                  {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />}
                  Conectar com ClickUp
                </button>
                {connected && (
                  <button type="button" onClick={() => setEditing(false)} className="px-3 py-2 text-xs text-slate-400">
                    Cancelar
                  </button>
                )}
              </div>
              <p className="text-[10px] text-slate-500">
                Você aprova a conexão numa tela do próprio ClickUp — nenhum token passa pelo navegador.{" "}
                <button type="button" onClick={() => setManualMode(true)} className="underline hover:text-slate-300">
                  Prefere colar um token pessoal manualmente?
                </button>
              </p>
            </div>
          ) : (
            <form onSubmit={(event) => void connectManually(event)} className="space-y-3">
              <label className="block">
                <span className="text-[10px] uppercase font-bold text-slate-400">Token pessoal do ClickUp</span>
                <input
                  type="password"
                  autoComplete="off"
                  required
                  value={token}
                  onChange={(event) => setToken(event.target.value)}
                  placeholder="pk_..."
                  className={inputClass}
                />
              </label>
              <p className="text-[10px] text-slate-500">
                O token fica cifrado no servidor e nunca volta para o navegador. Gere em ClickUp → Settings → Apps.
              </p>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setManualMode(false)} className="px-3 py-2 text-xs text-slate-400">
                  Usar OAuth em vez disso
                </button>
                {connected && (
                  <button type="button" onClick={() => setEditing(false)} className="px-3 py-2 text-xs text-slate-400">
                    Cancelar
                  </button>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white flex items-center gap-2 disabled:opacity-50"
                >
                  {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />} Conectar
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
