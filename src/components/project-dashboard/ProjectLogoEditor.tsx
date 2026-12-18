import { useEffect, useState } from 'react';
import { deleteField, doc, setDoc } from 'firebase/firestore';
import { ImageIcon, Loader2 } from 'lucide-react';
import { db } from '../../services/firebase';
import { useTranslation } from '../../hooks/useTranslation';
import { safeLogoUrl } from '../../utils/projectBanners';
import '../ProjectBanners.css';

/**
 * Logo do projeto (link https de imagem), mostrada na bandeira do projeto no Domus de cada membro.
 * Só o líder edita, em /configuracoes (seção "Logos dos seus projetos"); grava em `project_stats/{id}.logoUrl` como as outras edições do líder
 * (reafirmando a própria entrada de líder, para a regra de criação passar se o documento faltar).
 */
export default function ProjectLogoEditor({
  projectId,
  projectTitle,
  leaderUid,
  currentLogo,
}: {
  projectId: string;
  projectTitle: string;
  leaderUid: string;
  currentLogo?: unknown;
}) {
  const { t } = useTranslation();
  const saved = safeLogoUrl(currentLogo);
  const [value, setValue] = useState(saved ?? '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setValue(saved ?? '');
    setMessage(null);
  }, [projectId, saved]);

  const save = async (next: string | null) => {
    const logo = next === null ? null : safeLogoUrl(next);
    if (next !== null && !logo) {
      setMessage({ kind: 'error', text: t.dashboard.projectLogoInvalid });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      await setDoc(
        doc(db, 'project_stats', projectId),
        { title: projectTitle, members: { [leaderUid]: 'leader' }, logoUrl: logo ?? deleteField() },
        { merge: true }
      );
      if (!logo) setValue('');
      setMessage({ kind: 'ok', text: t.dashboard.projectLogoSaved });
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof Error ? error.message : String(error) });
    } finally {
      setSaving(false);
    }
  };

  const preview = safeLogoUrl(value);

  return (
    <div className="py-4 first:pt-0 last:pb-0 border-b border-white/5 last:border-b-0">
      <h3 className="flex items-center gap-2 text-sm font-bold text-white mb-3">
        <ImageIcon className="w-3.5 h-3.5 text-slate-400" /> {projectTitle}
      </h3>
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="project-banner-emblem shrink-0" aria-hidden="true">
          {preview ? <img src={preview} alt="" referrerPolicy="no-referrer" /> : null}
        </div>
        <div className="flex-1 min-w-0 space-y-2">
          <input
            type="url"
            inputMode="url"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="https://…"
            aria-label={`${t.dashboard.projectLogo}: ${projectTitle}`}
            className="w-full bg-slate-950/60 border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-100"
          />
          {message && (
            <p role="status" className={`text-[11px] ${message.kind === 'ok' ? 'text-emerald-400' : 'text-rose-400'}`}>
              {message.text}
            </p>
          )}
        </div>
        <div className="flex gap-2 shrink-0">
          <button
            type="button"
            disabled={saving || !value.trim()}
            onClick={() => void save(value)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-tyto-violet text-xs font-bold uppercase tracking-widest text-white disabled:opacity-50"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />} {t.dashboard.projectLogoSave}
          </button>
          {saved && (
            <button type="button" disabled={saving} onClick={() => void save(null)} className="px-4 py-2 rounded-lg border border-rose-500/40 text-xs font-bold uppercase tracking-widest text-rose-500 hover:bg-rose-500/10 disabled:opacity-50">
              {t.dashboard.projectLogoRemove}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
