import { useState } from "react";
import { Link2, Loader2, Unlink } from "lucide-react";
import { connectClickUp, disconnectClickUp } from "../../services/clickupService";
import { useAlertModal } from "../AlertModalProvider";

interface Props {
  projectId: string;
  connected: boolean;
  listId?: string;
  workspaceId?: string;
}

const inputClass =
  "w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:border-cyan-500/60 outline-none";

/**
 * Conexão do projeto com o ClickUp (só líder). O token vai direto para a API,
 * que o guarda cifrado e registra o webhook da lista; o navegador não o guarda.
 */
export default function ClickUpConnectPanel({ projectId, connected, listId, workspaceId }: Props) {
  const { showAlert, showConfirm } = useAlertModal();
  const [editing, setEditing] = useState(!connected);
  const [token, setToken] = useState("");
  const [list, setList] = useState(listId ?? "");
  const [workspace, setWorkspace] = useState(workspaceId ?? "");
  const [busy, setBusy] = useState(false);

  async function connect(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await connectClickUp(projectId, {
        token: token.trim(),
        listId: list.trim(),
        ...(workspace.trim() ? { workspaceId: workspace.trim() } : {}),
      });
      setToken("");
      setEditing(false);
      showAlert("Projeto conectado ao ClickUp. O webhook da lista foi registrado.", { type: "success" });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : "Erro ao conectar.", { type: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    const confirmed = await showConfirm("Desconectar o projeto do ClickUp? O webhook da lista será removido.", {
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
    <div className="p-6 rounded-xl bg-white/[0.03] border border-white/10">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xs font-mono uppercase tracking-widest text-white flex items-center gap-2">
          <Link2 className="w-4 h-4 text-cyan-400" aria-hidden="true" /> Integração com o ClickUp
        </h3>
        {connected && !editing && (
          <span className="text-[10px] font-mono text-emerald-400">✓ conectado · lista {listId}</span>
        )}
      </div>

      {connected && !editing ? (
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="px-3 py-1.5 text-xs font-bold rounded-lg border border-white/10 text-slate-300 hover:text-white"
          >
            Trocar token ou lista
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
        <form onSubmit={(event) => void connect(event)} className="grid gap-3 md:grid-cols-3">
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
          <label className="block">
            <span className="text-[10px] uppercase font-bold text-slate-400">ID da lista</span>
            <input required value={list} onChange={(event) => setList(event.target.value)} className={inputClass} />
          </label>
          <label className="block">
            <span className="text-[10px] uppercase font-bold text-slate-400">ID do Workspace (opcional)</span>
            <input value={workspace} onChange={(event) => setWorkspace(event.target.value)} className={inputClass} />
          </label>
          <p className="md:col-span-2 text-[10px] text-slate-500 self-center">
            O token fica cifrado no servidor e nunca volta para o navegador. Gere em ClickUp → Settings → Apps.
          </p>
          <div className="flex justify-end gap-2">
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
  );
}
