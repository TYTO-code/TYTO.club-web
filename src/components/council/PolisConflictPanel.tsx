import { useEffect, useState } from 'react';
import { Scale, Loader2 } from 'lucide-react';
import { usePolisList } from '../../hooks/usePolisList';
import { listPolisConflicts, recordPolisConflict } from '../../services/polisConflictService';
import { useAlertModal } from '../AlertModalProvider';
import type { PolisConflict } from '../../types/polisConflict';

interface PolisConflictPanelProps {
  countryCode: string;
  currentUid: string;
  currentName: string;
}

/** O Conselho resolve conflitos entre duas Polis do mesmo reino (`docs/ADMINISTRACAO_REINO.md` Art. 4º §3º). */
export default function PolisConflictPanel({ countryCode, currentUid, currentName }: PolisConflictPanelProps) {
  const { showAlert } = useAlertModal();
  const { polisList } = usePolisList();
  const countryPolis = polisList.filter((p) => p.countryCode === countryCode);

  const [conflicts, setConflicts] = useState<PolisConflict[]>([]);
  const [loading, setLoading] = useState(true);
  const [polisAId, setPolisAId] = useState('');
  const [polisBId, setPolisBId] = useState('');
  const [summary, setSummary] = useState('');
  const [resolution, setResolution] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listPolisConflicts(countryCode)
      .then(setConflicts)
      .catch((error) => console.error('Erro ao carregar conflitos entre Polis:', error))
      .finally(() => setLoading(false));
  }, [countryCode]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const polisA = countryPolis.find((p) => p.id === polisAId);
    const polisB = countryPolis.find((p) => p.id === polisBId);
    if (!polisA || !polisB || polisA.id === polisB.id || !summary.trim() || !resolution.trim()) {
      showAlert('Selecione duas Polis diferentes e preencha resumo e resolução.', { type: 'warning' });
      return;
    }
    setBusy(true);
    try {
      const id = await recordPolisConflict({
        countryCode,
        polisAId: polisA.id,
        polisAName: polisA.name,
        polisBId: polisB.id,
        polisBName: polisB.name,
        summary,
        resolution,
        resolvedByUid: currentUid,
        resolvedByName: currentName,
      });
      setConflicts((prev) => [{ id, countryCode, polisAId: polisA.id, polisAName: polisA.name, polisBId: polisB.id, polisBName: polisB.name, summary, resolution, resolvedByUid: currentUid, resolvedByName: currentName }, ...prev]);
      setPolisAId('');
      setPolisBId('');
      setSummary('');
      setResolution('');
      showAlert('Conflito registrado.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível registrar.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <Scale className="w-4 h-4 text-red-400" />
        Conflito entre Polis (Art. 4º §3º)
      </h4>
      <p className="text-xs text-slate-500 mb-4">O Conselho resolve conflitos entre duas Polis do mesmo reino.</p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-2 mb-5">
        <div className="grid grid-cols-2 gap-2">
          <select value={polisAId} onChange={(e) => setPolisAId(e.target.value)} disabled={busy} className="bg-black/50 border border-white/10 rounded-lg text-sm text-slate-200 h-10 px-3 outline-none cursor-pointer disabled:opacity-50">
            <option value="">Polis A...</option>
            {countryPolis.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select value={polisBId} onChange={(e) => setPolisBId(e.target.value)} disabled={busy} className="bg-black/50 border border-white/10 rounded-lg text-sm text-slate-200 h-10 px-3 outline-none cursor-pointer disabled:opacity-50">
            <option value="">Polis B...</option>
            {countryPolis.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <textarea value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Resumo do conflito" rows={2} disabled={busy} className="bg-black/50 border border-white/10 rounded-lg text-sm text-white p-3 outline-none disabled:opacity-50" />
        <textarea value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="Resolução" rows={2} disabled={busy} className="bg-black/50 border border-white/10 rounded-lg text-sm text-white p-3 outline-none disabled:opacity-50" />
        <button type="submit" disabled={busy} className="self-start bg-red-600 hover:bg-red-500 disabled:opacity-50 px-5 h-10 rounded-lg font-bold uppercase tracking-widest text-white text-xs flex items-center gap-2">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Registrar resolução'}
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-slate-500 font-mono">Carregando...</p>
      ) : conflicts.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono">Nenhum conflito registrado ainda.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {conflicts.map((c) => (
            <div key={c.id} className="bg-black/20 border border-white/5 rounded-lg p-3">
              <p className="text-xs text-slate-500 mb-1">{c.polisAName} × {c.polisBName}</p>
              <p className="text-sm text-slate-200">{c.summary}</p>
              <p className="text-sm text-emerald-300 mt-1">Resolução: {c.resolution}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
