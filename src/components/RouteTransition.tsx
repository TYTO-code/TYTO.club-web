import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Transição entre páginas: barra de progresso violeta no topo e entrada suave do conteúdo.
 * Só olha o `pathname` (mudar query/hash não conta como página nova). As animações são
 * desligadas por `prefers-reduced-motion` (ver `.route-progress`/`.page-enter` em base.scss).
 */
export default function RouteTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const anterior = useRef(pathname);
  const [rodando, setRodando] = useState(false);

  useEffect(() => {
    if (anterior.current === pathname) return;
    anterior.current = pathname;
    // Reinicia a animação mesmo em navegações seguidas.
    setRodando(false);
    const inicio = window.requestAnimationFrame(() => setRodando(true));
    const fim = window.setTimeout(() => setRodando(false), 900);
    return () => {
      window.cancelAnimationFrame(inicio);
      window.clearTimeout(fim);
    };
  }, [pathname]);

  return (
    <>
      {rodando && <div className="route-progress" aria-hidden="true" />}
      <div key={pathname} className="page-enter">
        {children}
      </div>
    </>
  );
}
