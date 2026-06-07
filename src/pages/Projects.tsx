import React, { useState } from 'react';
import Navbars from '../components/navbars.tsx';
import { Folder, User, Tag, X, Layers, Code2, Activity, ShieldAlert } from 'lucide-react';


interface Project {
  id: string;
  title: string;
  leader: string;
  niche: string;
  shortDescription: string;
  fullDescription: string;
  status: 'Pesquisa' | 'Em Desenvolvimento' | 'Ativo';
  techStack: string[];
}

interface ProjectsPageProps {
  userData: any;
}

// Dados mockados altamente alinhados aos projetos reais do laboratório
const operationalProjects: Project[] = [
  {
    id: '1',
    title: 'EngScan',
    leader: 'Dayvid Silva',
    niche: 'Construção Civil',
    shortDescription: 'Plataforma SaaS para automação de laudos técnicos e análise de imagens estruturais.',
    fullDescription: 'O EngScan utiliza Redes Neurais Convolucionais (CNNs) para escanear e diagnosticar anomalias em infraestruturas. O objetivo é automatizar a geração de laudos técnicos para engenheiros civis, garantindo alta precisão e velocidade na entrega do diagnóstico.',
    status: 'Em Desenvolvimento',
    techStack: ['Python', 'Next.js', 'TensorFlow', 'Figma']
  },
  {
    id: '2',
    title: 'TYRan',
    leader: 'Dayvid Silva',
    niche: 'Gestão Corporativa',
    shortDescription: 'Sistema de gestão de colaboradores com dashboard dinâmico em tempo real.',
    fullDescription: 'Uma solução completa para acompanhamento e gestão de equipes do clube. O sistema oferece métricas precisas, controle de acessos e painéis de controle em tempo real para otimizar o fluxo de trabalho e a distribuição de tarefas.',
    status: 'Ativo',
    techStack: ['React', 'Node.js', 'Firebase']
  },
  {
    id: '3',
    title: 'NextHelth',
    leader: 'João Rocha',
    niche: 'Saúde',
    shortDescription: 'Inovação tecnológica voltada para triagem de dados médicos e bem-estar.',
    fullDescription: 'Pesquisa e desenvolvimento de ferramentas de software para auxiliar profissionais da saúde no acompanhamento de pacientes, estruturação de dados médicos e previsão de diagnósticos baseados em histórico clínico.',
    status: 'Pesquisa',
    techStack: ['Java', 'PostgreSQL', 'Figma']
  }
];

export default function ProjectsPage({ userData }: ProjectsPageProps) {
  const [projects] = useState<Project[]>(operationalProjects);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'Ativo': 
        return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.1)]';
      case 'Em Desenvolvimento': 
        return 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20 shadow-[0_0_15px_rgba(6,180,212,0.1)]';
      case 'Pesquisa': 
        return 'text-purple-400 bg-purple-500/10 border-purple-500/20 shadow-[0_0_15px_rgba(168,85,247,0.1)]';
      default: 
        return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-cyan-500/30 relative">
      {/* Mesh Grid de Fundo do Dashboard */}
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20"></div>

      <Navbars />

      <main className="container mx-auto px-4 py-12 flex flex-col items-center relative z-10">
        <div className="w-full max-w-6xl space-y-8">
          
          {/* Cabeçalho da Página */}
          <div className="flex items-center gap-4 border-b border-white/5 pb-6">
            <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-xl shadow-[0_0_15px_rgba(6,180,212,0.1)]">
              <Folder className="w-8 h-8 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-2xl md:text-3xl font-black text-white uppercase tracking-tighter">
                Projetos TYTO
              </h2>
              <p className="text-xs text-slate-400 font-mono uppercase tracking-widest mt-1">
                Acompanhe as soluções e softwares em desenvolvimento na comunidade
              </p>
            </div>
          </div>

          {/* Grid de Cards de Projetos */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
            {projects.map((project) => (
              <div 
                key={project.id}
                onClick={() => setSelectedProject(project)}
                className="p-6 rounded-xl bg-slate-900/40 border border-white/5 hover:border-cyan-500/30 hover:bg-slate-900/60 transition-all duration-300 group cursor-pointer flex flex-col h-full relative overflow-hidden backdrop-blur-sm"
              >
                {/* Linha de brilho sutil no hover */}
                <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                <div className="flex justify-between items-start gap-4 mb-4">
                  <h3 className="text-lg font-bold text-white group-hover:text-cyan-400 transition-colors line-clamp-1">
                    {project.title}
                  </h3>
                  <span className={`text-[9px] font-mono uppercase font-black tracking-widest px-2.5 py-1 rounded-md border shrink-0 ${getStatusStyle(project.status)}`}>
                    {project.status}
                  </span>
                </div>

                <p className="text-xs text-slate-400 line-clamp-3 mb-6 flex-grow leading-relaxed">
                  {project.shortDescription}
                </p>

                <div className="space-y-2.5 pt-4 border-t border-white/5 mt-auto font-mono text-[11px]">
                  <div className="flex items-center gap-2 text-slate-300">
                    <Tag className="w-3.5 h-3.5 text-purple-400" />
                    <span className="text-slate-500 uppercase font-bold">Nicho:</span> 
                    <span className="text-slate-200">{project.niche}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <User className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="text-slate-500 uppercase font-bold">Líder:</span> 
                    <span className="text-slate-200">{project.leader}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      </main>

      {/* Modal Holográfico de Detalhes */}
      {selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-2xl bg-[#070c19] border border-cyan-900/40 rounded-2xl p-6 md:p-8 shadow-[0_0_50px_rgba(6,180,212,0.15)] max-h-[90vh] overflow-y-auto custom-scrollbar">
            
            {/* Botão de Fechar */}
            <button 
              onClick={() => setSelectedProject(null)}
              className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors p-1 bg-white/5 rounded-lg border border-white/5"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Cabeçalho do Modal */}
            <div className="flex items-center gap-4 mb-8">
              <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 shadow-[0_0_15px_rgba(6,180,212,0.1)]">
                <Layers className="w-7 h-7 text-cyan-400" />
              </div>
              <div>
                <h2 className="text-2xl font-black text-white uppercase tracking-tight mb-1.5">
                  {selectedProject.title}
                </h2>
                <div className="flex flex-wrap items-center gap-3">
                  <span className={`text-[9px] font-mono uppercase font-black tracking-widest px-2 py-0.5 rounded-md border ${getStatusStyle(selectedProject.status)}`}>
                    {selectedProject.status}
                  </span>
                  <span className="text-xs font-mono text-slate-400 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-purple-400" /> {selectedProject.niche}
                  </span>
                </div>
              </div>
            </div>

            {/* Corpo do Modal */}
            <div className="space-y-6">
              
              <div>
                <h4 className="text-[10px] font-mono font-bold uppercase tracking-widest text-cyan-500/80 mb-2 flex items-center gap-2">
                  <Activity className="w-3.5 h-3.5" />
                  Especificação Técnica e Escopo
                </h4>
                <p className="text-slate-300 leading-relaxed font-light text-sm bg-slate-900/40 p-4 rounded-xl border border-white/5">
                  {selectedProject.fullDescription}
                </p>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Container do Líder */}
                <div className="bg-slate-900/20 p-4 rounded-xl border border-white/5 flex flex-col justify-center">
                  <h4 className="text-[9px] font-mono font-bold uppercase tracking-widest text-slate-500 mb-2.5">Liderança Operacional</h4>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-purple-500/10 flex items-center justify-center border border-purple-500/20">
                      <User className="w-4 h-4 text-purple-400" />
                    </div>
                    <span className="text-sm font-bold text-white">{selectedProject.leader}</span>
                  </div>
                </div>

                {/* Container da Stack */}
                <div className="bg-slate-900/20 p-4 rounded-xl border border-white/5">
                  <h4 className="text-[9px] font-mono font-bold uppercase tracking-widest text-slate-500 mb-2 flex items-center gap-1.5">
                    <Code2 className="w-3 h-3 text-cyan-400" /> Infraestrutura / Stack
                  </h4>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {selectedProject.techStack.map((tech, idx) => (
                      <span 
                        key={idx} 
                        className="text-[10px] font-mono text-cyan-400 bg-cyan-950/40 px-2.5 py-1 rounded border border-cyan-500/10"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
