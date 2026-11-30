import { Castle, ExternalLink } from 'lucide-react';
import { ToolPanel, buttonPrimaryClass } from './DevToolsUI';

export default function MedievalLabLauncherTool() {
  return (
    <ToolPanel
      icon={Castle}
      title="Medieval Lab"
      description="Demonstração do tema Medieval: papel de parede do castelo e botões de pedra."
    >
      <div className="space-y-4">
        <p className="text-xs text-slate-400 leading-relaxed">
          Página isolada, sem o layout padrão do app — mostra o papel de parede do salão do castelo (arte do
          Castle Collis Angelus), títulos em Cinzel e os botões de pedra
          (<code className="font-mono text-violet-300">src/components/medieval/</code>) nas variantes pedra, bronze e
          vinho.
        </p>
        <a href="/medieval-lab" target="_blank" rel="noopener noreferrer" className={`${buttonPrimaryClass} inline-flex`}>
          Abrir Medieval Lab <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </ToolPanel>
  );
}
