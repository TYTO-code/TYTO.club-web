import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { PlayCircle, GraduationCap, X } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { HELP_FAB_CONTENT } from '../content/helpFab';
import { SCROLL_CLOSE_MS, shouldAnimateScrollClose } from '../utils/memberScroll';
import './HelpFab.css';

/**
 * Ícone flutuante de ajuda (Atena) no canto direito. Ao clicar abre um balão com duas opções:
 * Vídeos (/videos) e Tutoriais (/tutoriais). Fica fixo na borda direita, a 30% do topo, e só no desktop (some no celular).
 */
const HelpFab = () => {
  const { locale } = useTranslation();
  const text = HELP_FAB_CONTENT[locale];
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  // No Tema Medieval o rolo se enrola de volta antes de o balão sair; nos outros temas fecha na hora.
  const closeBubble = useCallback(() => {
    if (closeTimer.current) return;
    const finish = () => {
      closeTimer.current = null;
      setClosing(false);
      setOpen(false);
    };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (shouldAnimateScrollClose(document.documentElement.dataset.theme, reduced)) {
      setClosing(true);
      closeTimer.current = setTimeout(finish, SCROLL_CLOSE_MS);
    } else {
      finish();
    }
  }, []);

  useEffect(() => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    setClosing(false);
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeBubble();
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) closeBubble();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open, closeBubble]);

  const go = (to: string) => {
    navigate(to);
  };

  // Portal no <body>: um ancestral com transform/filter (temas, transição de rota) quebraria o `fixed`.
  return createPortal(
    <div className="help-fab" ref={rootRef} data-help-fab>
      {open && (
        <div className={`help-fab__bubble member-scroll-wrap${closing ? ' is-closing' : ''}`} role="dialog" aria-label={text.title}>
          <div className="help-fab__sheet">
          <p className="help-fab__title">{text.title}</p>
          <p className="help-fab__prompt">{text.prompt}</p>
          <button type="button" className="help-fab__option" onClick={() => go('/videos')} data-sound-silent>
            <PlayCircle aria-hidden="true" size={20} />
            <span>
              <strong>{text.videos}</strong>
              <small>{text.videosHint}</small>
            </span>
          </button>
          <button type="button" className="help-fab__option" onClick={() => go('/tutoriais')} data-sound-silent>
            <GraduationCap aria-hidden="true" size={20} />
            <span>
              <strong>{text.tutorials}</strong>
              <small>{text.tutorialsHint}</small>
            </span>
          </button>
          </div>
        </div>
      )}
      <button
        type="button"
        className="help-fab__btn"
        data-label={open ? undefined : text.title}
        onClick={() => (open ? closeBubble() : setOpen(true))}
        aria-label={open ? text.close : text.open}
        aria-expanded={open}
        data-sound-silent
      >
        <img className="help-fab__ring" src="/atena-runas.webp" alt="" aria-hidden="true" draggable={false} />
        {open ? (
          <X aria-hidden="true" size={22} />
        ) : (
          <img src="/atena-ajuda.webp" alt="" width={60} height={60} draggable={false} />
        )}
      </button>
    </div>,
    document.body,
  );
};

export default HelpFab;
