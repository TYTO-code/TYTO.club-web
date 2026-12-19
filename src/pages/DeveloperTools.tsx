'use client';

import { useMemo, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  Search,
  ArrowLeft,
  ArrowUpRight,
  TerminalSquare,
  FileJson,
  KeyRound,
  Fingerprint,
  Hash,
  Binary,
  Clock,
  Wand2,
  Database,
  Palette,
  Dot,
  Castle,
  Smartphone,
} from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import JsonFormatterTool from '../components/dev-tools/JsonFormatterTool';
import JwtDecoderTool from '../components/dev-tools/JwtDecoderTool';
import UuidGeneratorTool from '../components/dev-tools/UuidGeneratorTool';
import HashGeneratorTool from '../components/dev-tools/HashGeneratorTool';
import Base64Tool from '../components/dev-tools/Base64Tool';
import TimestampConverterTool from '../components/dev-tools/TimestampConverterTool';
import FakeDataGeneratorTool from '../components/dev-tools/FakeDataGeneratorTool';
import SqlValidatorTool from '../components/dev-tools/SqlValidatorTool';
import ThemeSwitcherTool from '../components/dev-tools/ThemeSwitcherTool';
import HalftoneLabLauncherTool from '../components/dev-tools/HalftoneLabLauncherTool';
import MedievalLabLauncherTool from '../components/dev-tools/MedievalLabLauncherTool';
import DeviceTransferTool from '../components/dev-tools/DeviceTransferTool';

interface DevToolDefinition {
  id: string;
  name: string;
  description: string;
  icon: LucideIcon;
  Component: React.ComponentType;
}

const DEV_TOOLS: DevToolDefinition[] = [
  {
    id: 'json',
    name: 'JSON Formatter',
    description: 'Formate, valide e visualize JSON com destaque de sintaxe.',
    icon: FileJson,
    Component: JsonFormatterTool,
  },
  {
    id: 'jwt',
    name: 'JWT Decoder',
    description: 'Decodifique o header e o payload de um JSON Web Token.',
    icon: KeyRound,
    Component: JwtDecoderTool,
  },
  {
    id: 'uuid',
    name: 'UUID Generator',
    description: 'Gere UUIDs v4 em lote, com ou sem hífens.',
    icon: Fingerprint,
    Component: UuidGeneratorTool,
  },
  {
    id: 'hash',
    name: 'Hash Generator',
    description: 'MD5, SHA1, SHA256 e SHA512 em tempo real.',
    icon: Hash,
    Component: HashGeneratorTool,
  },
  {
    id: 'base64',
    name: 'Base64 Encoder / Decoder',
    description: 'Codifique e decodifique texto em Base64.',
    icon: Binary,
    Component: Base64Tool,
  },
  {
    id: 'timestamp',
    name: 'Timestamp Converter',
    description: 'Converta entre Unix Timestamp e datas legíveis.',
    icon: Clock,
    Component: TimestampConverterTool,
  },
  {
    id: 'fakedata',
    name: 'Fake Data Generator',
    description: 'Gere registros fictícios para popular testes.',
    icon: Wand2,
    Component: FakeDataGeneratorTool,
  },
  {
    id: 'sql',
    name: 'SQL Validator',
    description: 'Valide a sintaxe e formate consultas SQL em diferentes dialetos.',
    icon: Database,
    Component: SqlValidatorTool,
  },
  {
    id: 'theme',
    name: 'Seletor de Tema',
    description: 'Troque entre os temas visuais registrados e veja uma prévia ao vivo.',
    icon: Palette,
    Component: ThemeSwitcherTool,
  },
  {
    id: 'halftone-lab',
    name: 'Halftone Lab',
    description: 'Demonstração completa do tema Halftone Dots: formação, distorção, botões, scroll reveal.',
    icon: Dot,
    Component: HalftoneLabLauncherTool,
  },
  {
    id: 'medieval-lab',
    name: 'Medieval Lab',
    description: 'Vitrine do tema Medieval: papel de parede do castelo e botões de pedra com friso de bronze.',
    icon: Castle,
    Component: MedievalLabLauncherTool,
  },
  {
    id: 'device-transfer',
    name: 'Enviar ao celular',
    description: 'Passe mensagens e arquivos entre computador e celular na mesma rede, sem WhatsApp.',
    icon: Smartphone,
    Component: DeviceTransferTool,
  },
];

export default function DeveloperTools() {
  const [search, setSearch] = useState('');
  const [activeToolId, setActiveToolId] = useState<string | null>(null);

  const filteredTools = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    if (!normalized) return DEV_TOOLS;

    return DEV_TOOLS.filter(
      (tool) =>
        tool.name.toLowerCase().includes(normalized) || tool.description.toLowerCase().includes(normalized)
    );
  }, [search]);

  const activeTool = DEV_TOOLS.find((tool) => tool.id === activeToolId) ?? null;
  const ActiveComponent = activeTool?.Component;

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-violet-500/30">
      <div className="bg-grid-fade" />

      <Navbars />

      <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-violet-900/20 via-slate-950 to-slate-950 pt-24 pb-16 px-6">
        <div className="mx-auto max-w-7xl space-y-8">
          <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-violet-400 text-[11px] font-bold uppercase tracking-widest mb-2">
                <TerminalSquare className="h-4 w-4" /> TYTO Labs
              </div>
              <h1 className="text-4xl md:text-5xl font-black tracking-tighter uppercase text-white">
                Developer Tools
              </h1>
              <p className="text-slate-400 text-sm mt-1 max-w-xl">
                Utilitários essenciais para o dia a dia de desenvolvimento. Tudo roda localmente no seu
                navegador
              </p>
            </div>

            <div className="relative w-full lg:max-w-xs">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 h-4 w-4" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar ferramenta..."
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-11 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500/50 transition-all"
              />
            </div>
          </header>

          {!activeTool ? (
            filteredTools.length === 0 ? (
              <div className="p-12 border-dashed text-center text-slate-500 font-mono text-xs uppercase tracking-wider cmd-card">
                Nenhuma ferramenta encontrada para "{search}".
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredTools.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => setActiveToolId(tool.id)}
                    className="group text-left p-5 hover:border-violet-500/50 hover:bg-violet-500/[0.06] hover:shadow-[0_0_30px_rgba(139,92,246,0.15)] transition-all animate-in fade-in duration-300 cmd-card"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="p-2.5 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-300 group-hover:bg-violet-500/20 transition-colors">
                        <tool.icon className="h-5 w-5" />
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-slate-600 group-hover:text-violet-400 transition-colors" />
                    </div>
                    <h3 className="text-sm font-bold text-white mb-1">{tool.name}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">{tool.description}</p>
                  </button>
                ))}
              </div>
            )
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-6 items-start">
              <aside className="hidden lg:block sticky top-24 space-y-1">
                <button
                  type="button"
                  onClick={() => setActiveToolId(null)}
                  className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-violet-300 transition-colors mb-4 px-2"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Todas as ferramentas
                </button>

                {filteredTools.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => setActiveToolId(tool.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-bold transition-all border ${
                      tool.id === activeToolId
                        ? 'bg-violet-500/15 text-violet-300 border-violet-500/30'
                        : 'text-slate-400 hover:bg-white/5 hover:text-slate-200 border-transparent'
                    }`}
                  >
                    <tool.icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{tool.name}</span>
                  </button>
                ))}
              </aside>

              <div className="lg:hidden -mx-6 px-6 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
                <button
                  type="button"
                  onClick={() => setActiveToolId(null)}
                  className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold uppercase text-slate-400 border border-white/10 bg-white/5"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Todas
                </button>

                {filteredTools.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => setActiveToolId(tool.id)}
                    className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all border ${
                      tool.id === activeToolId
                        ? 'bg-violet-500/15 text-violet-300 border-violet-500/30'
                        : 'text-slate-400 border-white/10 bg-white/5'
                    }`}
                  >
                    <tool.icon className="h-3.5 w-3.5" /> {tool.name}
                  </button>
                ))}
              </div>

              <div>{ActiveComponent && <ActiveComponent />}</div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
