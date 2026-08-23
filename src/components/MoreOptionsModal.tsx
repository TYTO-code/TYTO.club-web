import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Film, X, type LucideIcon } from 'lucide-react';

interface MoreOptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface OptionLink {
  href: string;
  label: string;
  icon: LucideIcon;
}

/** Páginas que não têm (ou não devem ter) um link fixo na navbar — acessadas por aqui em vez disso. */
const OPTIONS: OptionLink[] = [
  { href: '/videos', label: 'Vídeos', icon: Film },
];

/** Modal de opções gerais, aberto pelo botão de configurações da navbar. */
export default function MoreOptionsModal({ isOpen, onClose }: MoreOptionsModalProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#0b0e17]/95 border border-white/10 p-6 rounded-2xl w-full max-w-sm shadow-2xl font-sans text-slate-200 relative"
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-white font-bold tracking-tight text-lg">Mais opções</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-white/5 transition-colors">
            <X className="h-5 w-5 text-slate-400 hover:text-white" />
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {OPTIONS.map((option) => (
            <a
              key={option.href}
              href={option.href}
              onClick={onClose}
              className="flex items-center gap-3 text-slate-300 hover:text-cyan-400 hover:bg-white/5 transition-colors text-sm font-bold uppercase tracking-widest px-3 py-2.5 rounded-lg"
            >
              <option.icon className="w-4 h-4" />
              {option.label}
            </a>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}
