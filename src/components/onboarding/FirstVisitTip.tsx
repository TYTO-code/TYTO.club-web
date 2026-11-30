import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Lightbulb, X } from 'lucide-react';
import type { FirstVisitTipId } from '../../data/onboarding';
import { useOnboarding } from '../../hooks/useOnboarding';
import { tipForPath } from '../../utils/onboarding';

/**
 * Dica contextual da primeira visita a uma funcionalidade (missões, mapa, carteira...). Aparece uma
 * única vez por membro (gravado na API, vale em qualquer aparelho) e só para conta nova. Fica num canto,
 * sem cobrir a tela (não é modal), e é anunciada a leitores de tela.
 */
export default function FirstVisitTip() {
  const { view, content, update } = useOnboarding();
  const { pathname } = useLocation();
  const candidate = tipForPath(view, pathname);
  const [current, setCurrent] = useState<{ id: FirstVisitTipId; path: string } | null>(null);
  const [handled, setHandled] = useState<string[]>([]);

  // Nova dica para esta rota: mostra uma vez (ajuste de estado no render, sem efeito em cascata).
  if (candidate && !handled.includes(candidate)) {
    setHandled([...handled, candidate]);
    setCurrent({ id: candidate, path: pathname });
  }

  // Vista ao aparecer: a dica não volta mesmo se a pessoa sair da página sem fechar.
  const currentId = current?.id;
  useEffect(() => {
    if (currentId) void update({ tipSeen: currentId });
  }, [currentId, update]);

  // Saiu da página: a dica some.
  const tip = current && current.path === pathname ? current.id : null;

  if (!tip) return null;
  const text = content.tips[tip];

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed z-[90] bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-sm animate-in fade-in slide-in-from-bottom-2 duration-300 motion-reduce:animate-none"
    >
      {/* `.cmd-panel` já define `position`; por isso o painel fica dentro do contêiner fixo. */}
      <div className="cmd-panel p-4 flex items-start gap-3">
        <Lightbulb className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="flex-1 min-w-0">
          <p className="cmd-label mb-1">{content.tips.label}</p>
          <p className="text-sm font-bold text-white">{text.title}</p>
          <p className="text-xs text-slate-300 leading-relaxed mt-1">{text.text}</p>
          <button
            type="button"
            onClick={() => setCurrent(null)}
            className="onboarding-primary mt-3 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-[11px] font-bold uppercase tracking-widest text-white transition-colors"
          >
            {content.tips.gotIt}
          </button>
        </div>
        <button
          type="button"
          onClick={() => setCurrent(null)}
          aria-label={content.tips.gotIt}
          className="p-1 rounded text-slate-400 hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
