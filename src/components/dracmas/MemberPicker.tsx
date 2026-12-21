import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { PublicUser } from '../../services/userService';
import { SCROLL_CLOSE_MS, shouldAnimateScrollClose } from '../../utils/memberScroll';

interface MemberPickerProps {
  label: string;
  members: PublicUser[];
  selectedUid: string;
  onSelect: (uid: string) => void;
  loading?: boolean;
  disabled?: boolean;
}

const MAX_RESULTS = 8;

function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || '?';
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Escolha de membro com busca (combobox acessível): setas ↑↓ navegam, Enter escolhe, Esc fecha.
 * A busca ignora acento e maiúscula. O saldo dos outros membros não é mostrado: só nome e patente.
 */
export default function MemberPicker({ label, members, selectedUid, onSelect, loading = false, disabled = false }: MemberPickerProps) {
  const id = useId();
  const listId = `${id}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  const selected = members.find((member) => member.uid === selectedUid);

  const results = useMemo(() => {
    const needle = normalize(query.trim());
    const pool = needle ? members.filter((member) => normalize(member.name ?? '').includes(needle)) : members;
    return pool.slice(0, MAX_RESULTS);
  }, [members, query]);

  // No Tema Medieval o rolo se enrola de volta antes de a lista sair; nos outros temas fecha na hora.
  const closeList = (after?: () => void) => {
    const finish = () => {
      closeTimer.current = null;
      setClosing(false);
      setOpen(false);
      after?.();
    };
    if (closeTimer.current) return;
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (open && shouldAnimateScrollClose(document.documentElement.dataset.theme, reduced)) {
      setClosing(true);
      closeTimer.current = setTimeout(finish, SCROLL_CLOSE_MS);
    } else {
      finish();
    }
  };

  const choose = (uid: string) => {
    closeList(() => {
      onSelect(uid);
      setQuery('');
    });
  };

  if (selected) {
    return (
      <div>
        <span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">{label}</span>
        <div className="flex items-center gap-3 h-12 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3">
          <span aria-hidden="true" className="w-8 h-8 shrink-0 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center text-[11px] font-black text-amber-300">
            {initials(selected.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-white leading-tight">{selected.name}</p>
            <p className="truncate text-[11px] text-slate-500 leading-tight">{selected.tier}</p>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              onSelect('');
              setTimeout(() => inputRef.current?.focus(), 0);
            }}
            aria-label={`Trocar destinatário (${selected.name})`}
            className="shrink-0 w-7 h-7 rounded-md text-slate-500 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <label htmlFor={id} className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">
        {label}
      </label>
      <div className="flex items-center h-12 rounded-lg border border-white/10 bg-black/40 focus-within:border-amber-500/60 focus-within:ring-2 focus-within:ring-amber-500/20 transition-colors">
        <Search aria-hidden="true" className="w-4 h-4 mx-3 text-slate-500 shrink-0" />
        <input
          id={id}
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && results[active] ? `${id}-opt-${results[active].uid}` : undefined}
          autoComplete="off"
          disabled={disabled}
          placeholder={loading ? 'Carregando membros…' : 'Buscar membro pelo nome'}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setClosing(false);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => closeList(), 120)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setOpen(true);
              setActive((index) => Math.min(index + 1, results.length - 1));
            } else if (event.key === 'ArrowUp') {
              event.preventDefault();
              setActive((index) => Math.max(index - 1, 0));
            } else if (event.key === 'Enter' && open && results[active]) {
              event.preventDefault();
              choose(results[active].uid);
            } else if (event.key === 'Escape') {
              closeList();
            }
          }}
          className="flex-1 min-w-0 h-full bg-transparent pr-3 text-sm text-white outline-none focus-visible:outline-none placeholder:text-slate-600"
        />
      </div>

      {open && !loading && (
        <div className={`member-scroll-wrap absolute z-50 left-0 right-0 top-full mt-1${closing ? ' is-closing' : ''}`}>
        <ul id={listId} role="listbox" aria-label="Membros" className="max-h-60 overflow-y-auto cmd-card shadow-xl shadow-black/50">
          {results.length === 0 ? (
            <li role="option" aria-selected="false" aria-disabled="true" className="px-3 py-3 text-sm text-slate-500">
              Nenhum membro encontrado
            </li>
          ) : (
            results.map((member, index) => (
              <li
                key={member.uid}
                id={`${id}-opt-${member.uid}`}
                role="option"
                aria-selected={index === active}
                onMouseDown={(event) => {
                  event.preventDefault();
                  choose(member.uid);
                }}
                onMouseEnter={() => setActive(index)}
                className={`flex items-center gap-3 px-3 py-2 cursor-pointer ${index === active ? 'bg-white/10' : ''}`}
              >
                <span aria-hidden="true" className="w-7 h-7 shrink-0 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center text-[10px] font-black text-amber-300">
                  {initials(member.name)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-100">{member.name}</span>
                  <span className="block truncate text-[11px] text-slate-500">{member.tier}</span>
                </span>
              </li>
            ))
          )}
        </ul>
        </div>
      )}
    </div>
  );
}
