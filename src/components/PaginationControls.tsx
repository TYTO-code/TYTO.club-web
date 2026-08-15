import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationControlsProps {
  page: number;
  totalPages: number;
  onPrev: () => void;
  onNext: () => void;
}

export default function PaginationControls({ page, totalPages, onPrev, onNext }: PaginationControlsProps) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between gap-3 mt-4 pt-4 border-t border-white/5">
      <button
        type="button"
        disabled={page <= 1}
        onClick={onPrev}
        className="flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-slate-300 hover:text-white disabled:text-slate-600 disabled:cursor-not-allowed transition-colors"
      >
        <ChevronLeft className="w-3.5 h-3.5" /> Anterior
      </button>
      <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">
        Página {page} de {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={onNext}
        className="flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-slate-300 hover:text-white disabled:text-slate-600 disabled:cursor-not-allowed transition-colors"
      >
        Próxima <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
