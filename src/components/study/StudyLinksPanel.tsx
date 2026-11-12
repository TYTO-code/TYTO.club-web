import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check, ExternalLink, FileText, FolderGit2, Gem, GitMerge, Globe2, Hash, Library, Link2,
  Loader2, Lock, NotebookText, Pencil, Plus, Search, Tag, Trash2, X, type LucideIcon,
} from 'lucide-react';
import { useAlertModal } from '../AlertModalProvider';
import {
  createStudyLink, deleteStudyLink, listMyStudyLinks, updateStudyLink,
} from '../../services/studyLinkService';
import {
  addTags, detectPlatform, extractNoteMetadata, filterStudyLinks, isSafeStudyHref, PLATFORM_LABELS,
  STUDY_LINK_TAGS_MAX, suggestTags, tagCounts,
  type StudyLink, type StudyLinkPlatform, type StudyLinkVisibility,
} from '../../utils/studyLinks';

const PLATFORM_STYLE: Record<StudyLinkPlatform, { Icon: LucideIcon; className: string }> = {
  github: { Icon: FolderGit2, className: 'text-slate-100 bg-white/10 border-white/20' },
  notion: { Icon: NotebookText, className: 'text-stone-100 bg-stone-500/15 border-stone-400/30' },
  obsidian: { Icon: Gem, className: 'text-violet-300 bg-violet-500/15 border-violet-500/30' },
  'google-docs': { Icon: FileText, className: 'text-sky-300 bg-sky-500/15 border-sky-500/30' },
  gitlab: { Icon: GitMerge, className: 'text-orange-300 bg-orange-500/15 border-orange-500/30' },
  hackmd: { Icon: Hash, className: 'text-cyan-300 bg-cyan-500/15 border-cyan-500/30' },
  other: { Icon: Link2, className: 'text-amber-300 bg-amber-500/10 border-amber-500/25' },
};

function PlatformBadge({ platform, size = 'md' }: { platform: StudyLinkPlatform; size?: 'sm' | 'md' }) {
  const { Icon, className } = PLATFORM_STYLE[platform];
  const box = size === 'sm' ? 'w-6 h-6' : 'w-9 h-9';
  const icon = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4.5 h-4.5';
  return (
    <span
      className={`${box} shrink-0 rounded-lg border flex items-center justify-center ${className}`}
      title={PLATFORM_LABELS[platform]}
      aria-label={PLATFORM_LABELS[platform]}
    >
      <Icon className={icon} />
    </span>
  );
}

function hostLabel(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'obsidian:') {
      const vault = parsed.searchParams.get('vault');
      return vault ? `cofre local · ${vault}` : 'cofre local';
    }
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** Campo de tags com chips e sugestões das tags que o membro já usa. */
function TagInput({ value, onChange, known }: { value: string[]; onChange: (tags: string[]) => void; known: string[] }) {
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const suggestions = useMemo(() => suggestTags(draft, known, value), [draft, known, value]);
  const full = value.length >= STUDY_LINK_TAGS_MAX;

  const commit = (raw: string) => {
    if (!raw.trim()) return;
    onChange(addTags(value, raw.split(',')));
    setDraft('');
    setHighlight(0);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && suggestions.length) {
      e.preventDefault();
      setOpen(true);
      setHighlight((h) => (h + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp' && suggestions.length) {
      e.preventDefault();
      setHighlight((h) => (h - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Enter' || e.key === ',' || (e.key === 'Tab' && draft.trim())) {
      if (!draft.trim() && e.key === 'Enter') return; // deixa o Enter enviar o formulário
      e.preventDefault();
      commit(open && suggestions[highlight] && e.key !== ',' ? suggestions[highlight] : draft);
    } else if (e.key === 'Backspace' && !draft && value.length) {
      onChange(value.slice(0, -1));
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center gap-1.5 bg-black/40 border border-white/10 rounded-lg px-2 py-1.5 focus-within:border-amber-500/50">
        <Tag className="w-3.5 h-3.5 text-slate-500 shrink-0" />
        {value.map((tag) => (
          <span key={tag} className="flex items-center gap-1 text-[10px] font-mono bg-amber-500/10 text-amber-200 border border-amber-500/25 rounded px-1.5 py-0.5">
            #{tag}
            <button type="button" onClick={() => onChange(value.filter((t) => t !== tag))} className="hover:text-rose-300" aria-label={`Tirar #${tag}`}>
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        <input
          value={draft}
          disabled={full}
          onChange={(e) => { setDraft(e.target.value); setOpen(true); setHighlight(0); }}
          onKeyDown={onKeyDown}
          onFocus={() => setOpen(true)}
          onBlur={() => { setTimeout(() => setOpen(false), 120); if (draft.trim()) commit(draft); }}
          placeholder={full ? `Máximo de ${STUDY_LINK_TAGS_MAX} tags` : value.length ? '' : 'tags: java, estrutura-de-dados…'}
          className="flex-1 min-w-[8rem] bg-transparent text-xs text-slate-200 font-mono focus:outline-none disabled:opacity-50"
          aria-label="Tags da nota"
          role="combobox"
          aria-expanded={open && suggestions.length > 0}
          aria-autocomplete="list"
        />
      </div>
      {open && suggestions.length > 0 && !full && (
        <ul role="listbox" className="absolute z-30 mt-1 w-full max-h-44 overflow-y-auto bg-tyto-panel border border-white/10 rounded-lg shadow-xl py-1">
          {suggestions.map((tag, i) => (
            <li key={tag} role="option" aria-selected={i === highlight}>
              <button
                type="button"
                onMouseDown={(e) => { e.preventDefault(); commit(tag); }}
                className={`w-full text-left px-3 py-1 text-xs font-mono ${i === highlight ? 'bg-amber-500/15 text-amber-200' : 'text-slate-300 hover:bg-white/5'}`}
              >
                #{tag}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface FormState {
  title: string;
  url: string;
  tags: string[];
  visibility: StudyLinkVisibility;
}

const EMPTY_FORM: FormState = { title: '', url: '', tags: [], visibility: 'private' };

export default function StudyLinksPanel() {
  const { showAlert, showConfirm } = useAlertModal();
  const [links, setLinks] = useState<StudyLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');

  const [query, setQuery] = useState('');
  const [activeTags, setActiveTags] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const urlInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    listMyStudyLinks()
      .then((data) => { if (!cancelled) setLinks(data); })
      .catch((error: unknown) => {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : 'Não foi possível carregar seus links.');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const counts = useMemo(() => tagCounts(links), [links]);
  const knownTags = useMemo(() => counts.map((c) => c.tag), [counts]);
  const visible = useMemo(() => filterStudyLinks(links, query, activeTags), [links, query, activeTags]);
  const previewPlatform = detectPlatform(form.url);
  const isLocalObsidian = form.url.trim().startsWith('obsidian:');

  const toggleFilterTag = (tag: string) =>
    setActiveTags((current) => (current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag]));

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFormError(null);
    setImportText('');
    setImportOpen(false);
  };

  const startEdit = (link: StudyLink) => {
    setEditingId(link.id);
    setForm({ title: link.title, url: link.url, tags: link.tags, visibility: link.visibility });
    setFormError(null);
    urlInputRef.current?.focus();
  };

  const applyImport = () => {
    const meta = extractNoteMetadata(importText);
    if (!meta.title && meta.tags.length === 0) {
      setFormError('Não achei título nem tags nessa nota (frontmatter `tags:` ou #tags no texto).');
      return;
    }
    setForm((current) => ({
      ...current,
      title: current.title.trim() ? current.title : meta.title ?? current.title,
      tags: addTags(current.tags, meta.tags),
    }));
    setFormError(null);
    setImportOpen(false);
    setImportText('');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.url.trim() || !form.title.trim()) {
      setFormError('Preencha o link e o título.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const input = { ...form, visibility: isLocalObsidian ? 'private' as const : form.visibility };
      if (editingId) {
        const saved = await updateStudyLink(editingId, input);
        setLinks((current) => current.map((l) => (l.id === saved.id ? saved : l)));
      } else {
        const saved = await createStudyLink(input);
        setLinks((current) => [saved, ...current]);
      }
      resetForm();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Não foi possível salvar.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (link: StudyLink) => {
    const ok = await showConfirm(`Apagar o atalho "${link.title}"? A nota original não é afetada.`, {
      title: 'Apagar link',
      confirmLabel: 'Apagar',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await deleteStudyLink(link.id);
      setLinks((current) => current.filter((l) => l.id !== link.id));
      if (editingId === link.id) resetForm();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível apagar.', { type: 'error' });
    }
  };

  const copyLink = (link: StudyLink) => {
    navigator.clipboard.writeText(link.url).catch(() => undefined);
    setCopiedId(link.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <section className="hud-panel-amber !bg-tyto-panel/80 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="hud-label text-amber-400">
          <Library className="w-3.5 h-3.5" /> Links de Notas
        </h2>
        <p className="text-[10px] font-mono text-slate-500">
          Atalhos para suas notas no GitHub, Notion, Obsidian e outras plataformas, salvos na sua conta.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* FORMULÁRIO */}
        <form onSubmit={submit} className="lg:col-span-5 space-y-3 p-4 cmd-card self-start">
          <div className="flex items-center gap-2">
            {previewPlatform ? <PlatformBadge platform={previewPlatform} /> : (
              <span className="w-9 h-9 shrink-0 rounded-lg border border-dashed border-white/15 flex items-center justify-center text-slate-600">
                <Link2 className="w-4 h-4" />
              </span>
            )}
            <input
              ref={urlInputRef}
              type="text"
              inputMode="url"
              placeholder="https://github.com/… · notion.so/… · obsidian://open?…"
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              className="flex-1 min-w-0 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-500/50"
              aria-label="Link da nota"
            />
          </div>
          {previewPlatform && (
            <p className="text-[10px] font-mono text-slate-500 -mt-1">
              Plataforma: <span className="text-slate-300">{PLATFORM_LABELS[previewPlatform]}</span>
              {isLocalObsidian && ' · abre só no aparelho onde o cofre está'}
            </p>
          )}
          <input
            type="text"
            placeholder="Título da nota…"
            value={form.title}
            maxLength={120}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full bg-transparent text-sm font-bold border-b border-white/10 pb-1.5 focus:outline-none focus:border-amber-500/50 text-white"
            aria-label="Título da nota"
          />
          <TagInput value={form.tags} onChange={(tags) => setForm({ ...form, tags })} known={knownTags} />

          <div>
            <button
              type="button"
              onClick={() => setImportOpen(!importOpen)}
              className="text-[10px] font-mono uppercase tracking-widest text-violet-300 hover:text-violet-200 flex items-center gap-1"
            >
              <Gem className="w-3 h-3" /> {importOpen ? 'Fechar importação' : 'Puxar título e tags de uma nota do Obsidian'}
            </button>
            {importOpen && (
              <div className="mt-2 space-y-2">
                <textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder={'Cole aqui o conteúdo da nota (.md). Leio o frontmatter\n---\ntags: [java, spring]\n---\ne as #tags do texto. Nada é enviado.'}
                  className="w-full h-28 bg-black/50 text-slate-300 font-mono text-[10px] p-2 rounded-lg border border-white/5 resize-none focus:outline-none focus:border-violet-500/50"
                />
                <button
                  type="button"
                  onClick={applyImport}
                  className="bg-violet-600/15 hover:bg-violet-600/25 border border-violet-500/30 text-violet-200 text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-lg"
                >
                  Ler tags
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex rounded-lg border border-white/10 overflow-hidden text-[10px] font-mono uppercase tracking-widest" role="radiogroup" aria-label="Visibilidade">
              <button
                type="button"
                role="radio"
                aria-checked={form.visibility === 'private' || isLocalObsidian}
                onClick={() => setForm({ ...form, visibility: 'private' })}
                className={`px-2.5 py-1 flex items-center gap-1 ${form.visibility === 'private' || isLocalObsidian ? 'bg-white/10 text-white' : 'text-slate-500 hover:bg-white/5'}`}
              >
                <Lock className="w-3 h-3" /> Só eu
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={form.visibility === 'public' && !isLocalObsidian}
                disabled={isLocalObsidian}
                title={isLocalObsidian ? 'Link obsidian:// só abre no seu aparelho' : 'Outros membros podem ver'}
                onClick={() => setForm({ ...form, visibility: 'public' })}
                className={`px-2.5 py-1 flex items-center gap-1 disabled:opacity-40 ${form.visibility === 'public' && !isLocalObsidian ? 'bg-emerald-500/15 text-emerald-300' : 'text-slate-500 hover:bg-white/5'}`}
              >
                <Globe2 className="w-3 h-3" /> Pública
              </button>
            </div>
            <div className="flex gap-2">
              {editingId && (
                <button type="button" onClick={resetForm} className="px-3 py-1.5 text-xs text-slate-400 hover:text-white">
                  Cancelar
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="bg-amber-600/10 hover:bg-amber-600/20 border border-amber-500/30 text-amber-300 text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : editingId ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                {editingId ? 'Salvar alterações' : 'Adicionar link'}
              </button>
            </div>
          </div>
          {formError && <p className="text-[11px] text-rose-300" role="alert">{formError}</p>}
        </form>

        {/* LISTA */}
        <div className="lg:col-span-7 flex flex-col min-h-0">
          <div className="flex items-center gap-2 bg-black/40 border border-white/10 rounded-lg px-3 py-2 mb-3 focus-within:border-amber-500/50">
            <Search className="w-3.5 h-3.5 text-slate-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por título, link ou #tag…"
              className="flex-1 bg-transparent text-xs text-slate-200 focus:outline-none"
              aria-label="Buscar links de notas"
            />
          </div>

          {counts.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {counts.slice(0, 24).map(({ tag, count }) => {
                const active = activeTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleFilterTag(tag)}
                    aria-pressed={active}
                    className={`text-[10px] font-mono rounded px-1.5 py-0.5 border transition-colors ${active ? 'bg-amber-500/20 text-amber-200 border-amber-500/50' : 'bg-white/[0.03] text-slate-400 border-white/10 hover:text-slate-200'}`}
                  >
                    #{tag} <span className="opacity-60">{count}</span>
                  </button>
                );
              })}
              {(activeTags.length > 0 || query) && (
                <button type="button" onClick={() => { setActiveTags([]); setQuery(''); }} className="text-[10px] font-mono text-rose-300 hover:text-rose-200 px-1">
                  limpar filtros
                </button>
              )}
            </div>
          )}

          <div className="space-y-2 overflow-y-auto max-h-[420px] pr-1">
            {loading ? (
              <p className="text-xs text-slate-500 font-mono p-2 flex items-center gap-2"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Carregando…</p>
            ) : loadError ? (
              <p className="text-xs text-rose-300 p-2" role="alert">{loadError}</p>
            ) : links.length === 0 ? (
              <p className="text-xs text-slate-500 font-mono italic p-2 text-center">
                Nenhum link ainda. Cole o endereço de uma nota do GitHub, Notion ou Obsidian ao lado.
              </p>
            ) : visible.length === 0 ? (
              <p className="text-xs text-slate-500 font-mono italic p-2 text-center">Nenhuma nota com esse filtro.</p>
            ) : (
              visible.map((link) => {
                const safe = isSafeStudyHref(link.url);
                const local = link.url.startsWith('obsidian:');
                return (
                  <div key={link.id} className={`group flex items-start gap-3 p-3 rounded-lg border transition-colors ${editingId === link.id ? 'bg-white/10 border-amber-500/50' : 'bg-black/20 border-white/5 hover:bg-black/30'}`}>
                    <PlatformBadge platform={link.platform} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        {safe ? (
                          <a
                            href={link.url}
                            {...(local ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                            className="text-xs font-bold text-slate-100 hover:text-amber-300 truncate flex items-center gap-1"
                          >
                            {link.title}
                            <ExternalLink className="w-3 h-3 shrink-0 opacity-50" />
                          </a>
                        ) : (
                          <span className="text-xs font-bold text-slate-100 truncate">{link.title}</span>
                        )}
                        {link.visibility === 'public' ? (
                          <Globe2 className="w-3 h-3 text-emerald-400 shrink-0" aria-label="Pública" />
                        ) : (
                          <Lock className="w-3 h-3 text-slate-600 shrink-0" aria-label="Só você vê" />
                        )}
                      </div>
                      <p className="text-[10px] font-mono text-slate-500 truncate">{hostLabel(link.url)}</p>
                      {link.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {link.tags.map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => toggleFilterTag(tag)}
                              className={`text-[9px] font-mono rounded px-1 py-px border ${activeTags.includes(tag) ? 'bg-amber-500/20 text-amber-200 border-amber-500/40' : 'bg-white/[0.03] text-slate-400 border-white/10 hover:text-slate-200'}`}
                            >
                              #{tag}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
                      <button type="button" onClick={() => copyLink(link)} className="p-1 text-slate-500 hover:text-white" title="Copiar link">
                        {copiedId === link.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Link2 className="w-3.5 h-3.5" />}
                      </button>
                      <button type="button" onClick={() => startEdit(link)} className="p-1 text-slate-500 hover:text-amber-300" title="Editar">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => remove(link)} className="p-1 text-slate-500 hover:text-rose-400" title="Apagar">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
