import { useState } from 'react';
import type { TranslationType } from '../../config/locales';
import { connectRegisteredProjects, type BulkConnectItem } from '../../services/gerenteService';

type G = TranslationType['gerente'];

const TONE: Record<BulkConnectItem['status'], string> = {
  conectar: 'text-violet-300',
  conectado: 'text-emerald-300',
  falhou: 'text-rose-300',
  ja_conectado: 'text-slate-400',
  compartilhado: 'text-amber-300',
};

/**
 * Admin: conecta de uma vez os projetos que já têm o ID do ClickUp cadastrado (`/gerente`). Sempre
 * simula primeiro; só conecta depois de ver a lista. Quem decide o que entra é a API.
 */
export default function BulkConnect({ g, onDone }: { g: G; onDone: () => Promise<void> }) {
  const [items, setItems] = useState<BulkConnectItem[] | null>(null);
  const [simulation, setSimulation] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (apply: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const result = await connectRegisteredProjects(apply);
      setItems(result.itens);
      setSimulation(result.simulacao);
      if (apply) await onDone();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const pending = items?.some((i) => i.status === 'conectar') ?? false;

  return (
    <div className="space-y-3 border border-violet-500/30 bg-violet-500/[0.04] p-3 mb-4">
      <p className="text-[10px] font-black uppercase tracking-widest text-violet-300">{g.bulkTitle}</p>
      <p className="text-[11px] text-slate-400">{g.bulkHint}</p>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => void run(false)}
          className="border border-violet-500/50 bg-violet-500/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-violet-100 hover:bg-violet-500/20 disabled:opacity-50"
        >
          {g.bulkPreview}
        </button>
        {items && simulation && pending && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void run(true)}
            className="border border-emerald-500/50 bg-emerald-500/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-emerald-100 hover:bg-emerald-500/20 disabled:opacity-50"
          >
            {g.bulkApply}
          </button>
        )}
      </div>
      {items && (
        <div className="space-y-2">
          <p role="status" className="text-[11px] text-slate-500">{simulation ? g.bulkPreviewNote : g.bulkDoneNote}</p>
          {items.length === 0 ? (
            <p className="text-[11px] text-slate-500">{g.bulkEmpty}</p>
          ) : (
            <ul className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
              {items.map((item) => (
                <li key={item.projectId} className="text-xs">
                  <span className="text-white font-bold">{item.titulo}</span>{' '}
                  <span className={`text-[10px] uppercase tracking-widest ${TONE[item.status]}`}>{g.bulkStatus[item.status]}</span>
                  <p className="text-[11px] text-slate-400 break-words">{item.mensagem}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
    </div>
  );
}
