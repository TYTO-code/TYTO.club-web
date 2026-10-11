import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import Navbars from '../components/navbars';
import LeadsPanel from '../components/leads/LeadsPanel';
import ProfilesPanel from '../components/leads/ProfilesPanel';
import SelectionsPanel from '../components/leads/SelectionsPanel';
import CollectorBanner from '../components/leads/CollectorBanner';
import { canSellRole } from '../utils/leadSelection';
import { useLeadProjects } from '../hooks/useLeads';

type Tab = 'leads' | 'selecoes' | 'perfis';

/** Leads por projeto (Mercúrio): tabela com contato mascarado + perfis de busca (o formulário). */
export default function Leads() {
  const { projects, loading, error } = useLeadProjects();
  const [selectedId, setSelectedId] = useState<string>('');
  const [tab, setTab] = useState<Tab>('leads');

  const project = projects.find((p) => p.id === selectedId) ?? projects[0];
  const canManage = project?.pode_gerir_perfis === true;
  const isSeller = canSellRole(project?.meu_papel);
  const activeTab: Tab = tab === 'perfis' && canManage ? 'perfis' : tab === 'selecoes' && isSeller ? 'selecoes' : 'leads';

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-violet-500/30">
      <Navbars />
      <main className="container mx-auto px-4 py-10 max-w-6xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-violet-300">Mercúrio</p>
            <h1 className="text-3xl font-black uppercase tracking-tight text-white">Leads</h1>
          </div>
          {projects.length > 0 && (
            <label className="text-[10px] uppercase tracking-widest text-slate-500">
              Projeto
              <select
                value={project?.id ?? ''}
                onChange={(e) => setSelectedId(e.target.value)}
                className="mt-1 block min-w-56 bg-black/40 border border-white/10 focus:border-violet-500/60 px-3 py-2 text-sm text-white normal-case tracking-normal outline-none"
              >
                {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </label>
          )}
        </header>

        {loading && <div role="status" className="cmd-card p-8 text-xs text-slate-500">Carregando seus projetos…</div>}
        {error && <p role="alert" className="cmd-card p-4 text-sm text-rose-300">{error}</p>}

        {!loading && !error && !project && (
          <div className="cmd-card p-10 text-center space-y-3">
            <ShieldAlert className="w-8 h-8 text-violet-400 mx-auto" aria-hidden="true" />
            <p className="text-sm font-bold text-white">Você ainda não tem acesso a leads de nenhum projeto</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              O acesso é de líderes, parceiros e vendedores aprovados de um projeto. Peça ao líder do projeto para aprovar o seu vínculo
              {' '}(<Link to="/projects" className="text-violet-300 underline">ver projetos</Link>).
            </p>
          </div>
        )}

        {project && (
          <>
            {canManage && <CollectorBanner key={project.id} projectId={project.id} />}
            <div role="tablist" aria-label="Seções" className="flex gap-1 border-b border-white/10">
              {([['leads', 'Leads'], ['selecoes', 'Minhas seleções'], ['perfis', 'Perfis de busca']] as Array<[Tab, string]>)
                .filter(([id]) => id === 'leads' || (id === 'selecoes' && isSeller) || (id === 'perfis' && canManage))
                .map(([id, label]) => (
                  <button
                    key={id}
                    role="tab"
                    aria-selected={activeTab === id}
                    onClick={() => setTab(id)}
                    className={`px-4 py-2 text-xs font-bold uppercase tracking-widest border-b-2 -mb-px ${
                      activeTab === id ? 'border-violet-400 text-white' : 'border-transparent text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
            </div>
            {/* `key` reinicia filtros e formulário ao trocar de projeto */}
            {activeTab === 'leads' && <LeadsPanel key={project.id} project={project} />}
            {activeTab === 'selecoes' && <SelectionsPanel key={project.id} project={project} />}
            {activeTab === 'perfis' && <ProfilesPanel key={project.id} project={project} />}
          </>
        )}
      </main>
    </div>
  );
}
