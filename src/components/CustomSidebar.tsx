'use client';

import { useState, type FormEvent } from 'react';
import { doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from '../services/firebase';
import { Link2, Plus, X, ExternalLink, Loader2, ChevronDown } from 'lucide-react';

export interface SidebarLink {
  id: string;
  label: string;
  url: string;
}

interface CustomSidebarProps {
  userId?: string;
  links?: SidebarLink[];
}

function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

export default function CustomSidebar({ userId, links = [] }: CustomSidebarProps) {
  // No celular a lista começa recolhida e só abre ao toque; no desktop o painel
  // continua abrindo por hover (classes `lg:`).
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setLabel('');
    setUrl('');
    setError(null);
    setIsAdding(false);
  };

  const handleAdd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!userId) return;

    const trimmedLabel = label.trim();
    const trimmedUrl = url.trim();

    if (!trimmedLabel || !trimmedUrl) {
      setError('Preencha o nome e o link do botão.');
      return;
    }

    setSubmitting(true);
    setError(null);

    const newLink: SidebarLink = {
      id: crypto.randomUUID(),
      label: trimmedLabel,
      url: trimmedUrl,
    };

    try {
      await updateDoc(doc(db, 'users', userId), {
        sidebarLinks: arrayUnion(newLink),
      });
      resetForm();
    } catch (submitError) {
      console.error('Erro ao adicionar botão:', submitError);
      setError('Não foi possível salvar o botão. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (link: SidebarLink) => {
    if (!userId) return;

    setRemovingId(link.id);

    try {
      await updateDoc(doc(db, 'users', userId), {
        sidebarLinks: arrayRemove(link),
      });
    } catch (removeError) {
      console.error('Erro ao remover botão:', removeError);
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <aside className="group/sidebar w-full lg:w-14 lg:hover:w-56 shrink-0 lg:sticky lg:top-24 lg:overflow-hidden transition-all duration-300 ease-in-out">
      <div className="p-4 space-y-3 cmd-card">
        <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">
          <button
            type="button"
            onClick={() => setMobileOpen((aberto) => !aberto)}
            aria-expanded={mobileOpen}
            className="w-full flex items-center gap-2 px-1 whitespace-nowrap uppercase tracking-widest font-bold lg:pointer-events-none lg:cursor-default"
          >
            <Link2 className="w-3.5 h-3.5 shrink-0" />
            <span className="lg:hidden lg:group-hover/sidebar:inline">Meus atalhos</span>
            <ChevronDown
              className={`w-4 h-4 ml-auto shrink-0 transition-transform lg:hidden ${mobileOpen ? 'rotate-180' : ''}`}
            />
          </button>
        </h3>

        <div className={`${mobileOpen ? 'block' : 'hidden'} lg:hidden lg:group-hover/sidebar:block space-y-3`}>
        <div className="space-y-1.5">
          {links.map((link) => (
            <div key={link.id} className="group relative">
              <a
                href={link.url}
                target={isExternalUrl(link.url) ? '_blank' : undefined}
                rel={isExternalUrl(link.url) ? 'noopener noreferrer' : undefined}
                className="flex items-center justify-between gap-2 rounded-lg bg-white/5 hover:bg-tyto-violet/10 border border-white/5 hover:border-tyto-violet/30 px-3 py-2.5 text-xs font-bold text-slate-300 hover:text-violet-300 transition-all"
              >
                <span className="truncate">{link.label}</span>
                {isExternalUrl(link.url) && <ExternalLink className="w-3 h-3 shrink-0 opacity-50" />}
              </a>

              <button
                type="button"
                onClick={() => handleRemove(link)}
                disabled={removingId === link.id}
                aria-label={`Remover ${link.label}`}
                className="absolute -right-1.5 -top-1.5 hidden group-hover:flex items-center justify-center w-4 h-4 rounded-full bg-red-500/80 text-white hover:bg-red-500 disabled:opacity-50"
              >
                {removingId === link.id ? (
                  <Loader2 className="w-2.5 h-2.5 animate-spin" />
                ) : (
                  <X className="w-2.5 h-2.5" />
                )}
              </button>
            </div>
          ))}

          {links.length === 0 && !isAdding && (
            <p className="text-[11px] text-slate-500 italic px-1">Nenhum atalho ainda.</p>
          )}
        </div>

        {isAdding ? (
          <form onSubmit={handleAdd} className="space-y-2 pt-2 border-t border-white/5">
            {error && <p className="text-[10px] text-red-400 px-1">{error}</p>}

            <input
              type="text"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder="Nome do botão"
              maxLength={40}
              disabled={submitting}
              autoFocus
              className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs text-white outline-none focus:border-tyto-violet/60 placeholder-slate-600 disabled:opacity-50"
            />
            <input
              type="text"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="Link (ex: /missions ou https://...)"
              disabled={submitting}
              className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs text-white outline-none focus:border-tyto-violet/60 placeholder-slate-600 disabled:opacity-50"
            />

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-tyto-violet hover:bg-tyto-violet-hover text-white text-[11px] font-black uppercase py-2 transition-colors disabled:opacity-50"
              >
                {submitting ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                {submitting ? 'Salvando...' : 'Salvar'}
              </button>
              <button
                type="button"
                onClick={resetForm}
                disabled={submitting}
                className="rounded-lg border border-white/10 px-3 text-[11px] font-bold uppercase text-slate-400 hover:text-white transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setIsAdding(true)}
            disabled={!userId}
            className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/10 hover:border-tyto-violet/40 text-slate-400 hover:text-violet-300 text-[11px] font-bold uppercase py-2.5 transition-colors disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" /> Adicionar botão
          </button>
        )}
        </div>
      </div>
    </aside>
  );
}
