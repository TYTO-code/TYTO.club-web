import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { MoreVertical } from 'lucide-react';

export interface MobileAction {
  key: string;
  label: string;
  icon?: ReactNode;
  /** Link interno (`/rota`) ou externo; ignorado se `onClick` for informado. */
  href?: string;
  onClick?: () => void;
  /** Para ações liga/desliga: mostra o estado atual ao lado do rótulo. */
  active?: boolean;
}

interface MobileActionMenuProps {
  actions: MobileAction[];
  label?: string;
}

/**
 * Menu de três pontos que substitui uma fileira de botões no celular. Quem usa
 * esconde a fileira com `hidden md:flex` e monta este menu com `md:hidden`.
 */
export default function MobileActionMenu({ actions, label = 'Ações' }: MobileActionMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const fora = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', fora);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', fora);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  if (actions.length === 0) return null;

  const itemClass =
    'w-full flex items-center gap-3 px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-200 hover:bg-white/10 transition-colors';

  return (
    <div ref={ref} className="relative md:hidden self-end">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
      >
        <MoreVertical size={20} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-2 w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-white/10 bg-[#0b0b10] shadow-2xl"
        >
          {actions.map((acao) => {
            const conteudo = (
              <>
                {acao.icon}
                <span className="flex-1">{acao.label}</span>
                {acao.active !== undefined && (
                  <span className={acao.active ? 'text-emerald-400' : 'text-slate-600'}>
                    {acao.active ? '●' : '○'}
                  </span>
                )}
              </>
            );
            if (acao.onClick || !acao.href) {
              return (
                <button
                  key={acao.key}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    acao.onClick?.();
                    setOpen(false);
                  }}
                  className={itemClass}
                >
                  {conteudo}
                </button>
              );
            }
            return /^https?:\/\//i.test(acao.href) ? (
              <a key={acao.key} role="menuitem" href={acao.href} className={itemClass}>
                {conteudo}
              </a>
            ) : (
              <Link key={acao.key} role="menuitem" to={acao.href} className={itemClass}>
                {conteudo}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
