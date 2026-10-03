import { Dot, ExternalLink } from 'lucide-react';
import { ToolPanel, buttonPrimaryClass } from './DevToolsUI';

export default function HalftoneLabLauncherTool() {
  return (
    <ToolPanel
      icon={Dot}
      title="Halftone Lab"
      description="Demonstração do tema Halftone Dots: formação, distorção, reconstrução, botões e scroll reveal."
    >
      <div className="space-y-4">
        <p className="text-xs text-slate-400 leading-relaxed">
          Página isolada, sem o layout padrão do app (fundo preto puro, tipografia própria) — mostra o
          motor de meio-tom (<code className="font-mono text-violet-300">src/components/halftone/</code>)
          num hero com imagem convertida em pontos ao vivo, mais seções de scroll reveal e botões que se
          desfazem em pontos no hover.
        </p>
        <a href="/halftone-lab" target="_blank" rel="noopener noreferrer" className={`${buttonPrimaryClass} inline-flex`}>
          Abrir Halftone Lab <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </ToolPanel>
  );
}
