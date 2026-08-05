'use client'

import React, { useState } from 'react';
import { createUserByAdmin } from '../services/userService';
import {
  createMissionWithRewardPool,
  type CreateMissionInput,
} from '../services/missionService';
import { Terminal, ShieldCheck, UserPlus, Swords, Mail, Lock, User, Loader2, FolderPlus, Globe } from 'lucide-react';
import CreateProjectModal from './CreateProjectModal';

export default function AdminPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'missions' | 'users' | 'projects'>('missions');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCreateProjectModalOpen, setIsCreateProjectModalOpen] = useState(false);

  const [newMission, setNewMission] = useState({
    title: '',
    description: '',
    rewardXp: 0,
    rewardDracmas: 0,
    minTier: 'Neófito',
    category: 'Backend',
    targetCountry: 'BR'
  });

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: '',
    nationality: ''
  });

  const handleCreateMission = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const title = newMission.title.trim();
    const description = newMission.description.trim();
    const rewardXp = Number(newMission.rewardXp);
    const rewardDracmas = Number(newMission.rewardDracmas);

    if (!title) {
      alert('Informe o título da missão.');
      return;
    }

    if (!description) {
      alert('Informe a descrição da missão.');
      return;
    }

    if (!Number.isInteger(rewardXp) || rewardXp < 0) {
      alert('A recompensa em XP deve ser um número inteiro maior ou igual a zero.');
      return;
    }

    if (!Number.isInteger(rewardDracmas) || rewardDracmas < 1) {
      alert('A recompensa em Dracmas deve ser um número inteiro maior que zero.');
      return;
    }

    const missionData: CreateMissionInput = {
      title,
      description,
      category: newMission.category,
      minTier: newMission.minTier,
      rewardXp,
      rewardDracmas,
      scope: 'public',
      targetCountry: newMission.targetCountry,
      targetCountries:
        newMission.targetCountry === 'GLOBAL'
          ? ['GLOBAL']
          : [newMission.targetCountry],
    };

    setIsSubmitting(true);

    try {
      const result = await createMissionWithRewardPool(missionData);

      alert(
        `Missão criada com sucesso!\n` +
        `Dracmas reservados: ${result.rewardDracmas}\n` +
        `Saldo restante: ${result.remainingBalance}`
      );

      setNewMission({
        title: '',
        description: '',
        rewardXp: 0,
        rewardDracmas: 0,
        minTier: 'Neófito',
        category: 'Backend',
        targetCountry: 'BR'
      });

    } catch (error) {
      console.error('Erro ao criar missão:', error);
      alert(
        error instanceof Error
          ? error.message
          : 'Falha ao criar missão.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateUser = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const normalizedName = newUser.name.trim();
    const normalizedEmail = newUser.email.trim().toLowerCase();

    if (!normalizedName) {
      alert('Informe o nome do recruta.');
      return;
    }

    if (!normalizedEmail) {
      alert('Informe o e-mail do recruta.');
      return;
    }

    if (newUser.password.length < 6) {
      alert('A senha provisória deve possuir pelo menos 6 caracteres.');
      return;
    }

    setIsSubmitting(true);

    try {
      const createdUser = await createUserByAdmin(
        normalizedName,
        normalizedEmail,
        newUser.password,
        newUser.role,
        newUser.nationality
      );

      alert(`Recruta ${createdUser.name} ingressado com sucesso!`);

      setNewUser({
        name: '',
        email: '',
        password: '',
        role: '',
        nationality: 'BR'
      });

      setIsOpen(false);
    } catch (error) {
      console.error('Erro ao criar usuário:', error);
      alert(
        error instanceof Error
          ? error.message
          : 'Falha ao criar usuário.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2 bg-red-500/10 border border-red-500/50 text-red-500 rounded-lg font-bold text-xs uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all w-full sm:w-auto justify-center"
      >
        <ShieldCheck className="w-4 h-4" />
        Painel do Conselheiro
      </button>
    );
  }

  return (
    <div className="w-full p-4 sm:p-6 bg-slate-900/90 border border-red-500/30 rounded-xl mb-8 font-sans text-slate-200">

      <div className="flex flex-col gap-4 mb-6 pb-4 border-b border-white/5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6 w-full sm:w-auto">
          <h3 className="text-white font-black uppercase tracking-tighter flex items-center gap-2 text-sm sm:text-base whitespace-nowrap">
            <Terminal className="w-5 h-5 text-red-500" />
            Terminal de Comando
          </h3>

          <div className="flex gap-1 bg-black/40 p-1 rounded-lg border border-white/5 w-full sm:w-auto justify-start">
            <button
              type="button"
              onClick={() => setActiveTab('missions')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-all ${activeTab === 'missions'
                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                : 'text-slate-400 hover:text-slate-200'
                }`}
            >
              <Swords className="w-3.5 h-3.5" />
              Missões
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('users')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-all ${activeTab === 'users'
                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                : 'text-slate-400 hover:text-slate-200'
                }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Recrutar
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('projects')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-all ${activeTab === 'projects'
                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                : 'text-slate-400 hover:text-slate-200'
                }`}
            >
              <FolderPlus className="w-3.5 h-3.5" />
              Projetos
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="text-slate-500 hover:text-white text-xs font-mono self-end sm:self-auto"
        >
          Fechar
        </button>
      </div>

      {activeTab === 'missions' && (
        <form onSubmit={handleCreateMission} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5 w-full">
            <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">Título da Missão</label>
            <input 
              type="text"
              placeholder="Ex: Refatorar API de Autenticação"
              value={newMission.title}
              className="bg-black/50 border border-white/10 p-3 rounded-lg text-sm text-white focus:border-red-500/50 outline-none w-full h-11"
              onChange={(e) => setNewMission({...newMission, title: e.target.value})}
              required
            />
          </div>
          
          <div className="flex flex-col gap-1.5 w-full">
            <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">Patente Mínima Requerida</label>
            <select 
              value={newMission.minTier}
              className="bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-slate-300 h-11 px-3 outline-none transition-all cursor-pointer w-full"
              onChange={(e) => setNewMission({...newMission, minTier: e.target.value})}
            >
              <optgroup label="Níveis de Formação" className="bg-slate-950 text-slate-400 font-bold">
                <option value="Neófito">Neófito (50 XP)</option>
                <option value="Escudeiro">Escudeiro (200 XP)</option>
              </optgroup>
              <optgroup label="Níveis de Combate" className="bg-slate-950 text-slate-200 font-bold">
                <option value="Armeiro">Armeiro (800 XP)</option>
                <option value="Veterano">Veterano (3.200 XP)</option>
                <option value="Mestre de Armas">Mestre de Armas (12.800 XP)</option>
              </optgroup>
              <optgroup label="Oficiais de Campo" className="bg-slate-950 text-emerald-400 font-bold">
                <option value="Desafiante Legionário">Desafiante Legionário (51.200 XP)</option>
                <option value="Oficial">Oficial (204.800 XP)</option>
                <option value="Centurião">Centurião (819.200 XP)</option>
              </optgroup>
              <optgroup label="Nobreza" className="bg-slate-950 text-indigo-400 font-bold">
                <option value="Comandante">Comandante (3.276.800 XP)</option>
                <option value="Dom">Dom (13.107.200 XP)</option>
                <option value="Barão">Barão (52.428.800 XP)</option>
              </optgroup>
              <optgroup label="Alto Comando" className="bg-slate-950 text-amber-500 font-bold">
                <option value="Senhor da Guerra">Senhor da Guerra (209.715.200 XP)</option>
                <option value="Suserano">Suserano (838.860.800 XP)</option>
                <option value="Monarca">Monarca (3.355.443.200 XP)</option>
              </optgroup>
              <optgroup label="Nível Divino" className="bg-slate-950 text-fuchsia-400 font-bold">
                <option value="Dominador">Dominador (13.421.772.800 XP)</option>
                <option value="Renovek">Renovek (53.687.091.200 XP)</option>
                <option value="Omni">Omni (214.748.364.800 XP)</option>
              </optgroup>
            </select>
          </div>

          <div className="flex flex-col gap-1.5 w-full">
            <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">Categoria do Objetivo</label>
            <select
              value={newMission.category}
              className="bg-black/50 border border-white/10 p-3 rounded-lg text-sm text-slate-300 focus:border-red-500/50 outline-none w-full h-11"
              onChange={(e) => setNewMission({...newMission, category: e.target.value})}
            >
              <option value="Infra">Infraestrutura</option>
              <option value="Backend">Backend</option>
              <option value="IA">Inteligência Artificial (IA)</option>
              <option value="Frontend">Frontend</option>
              <option value="Comercial">Comercial</option>
              <option value="Arquitetura">Arquitetura de Software</option>
              <option value="Segurança">Cybersegurança</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5 w-full">
            <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">Nacionalidade Alvo</label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <select 
                value={newMission.targetCountry}
                onChange={(e) => setNewMission({...newMission, targetCountry: e.target.value})}
                className="w-full bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-slate-300 h-11 pl-10 pr-4 outline-none transition-all appearance-none cursor-pointer"
              >
                <option value="BR">🇧🇷 Brasil (BR)</option>
                <option value="US">🇺🇸 Estados Unidos (US)</option>
                <option value="PT">🇵🇹 Portugal (PT)</option>
                <option value="ES">🇪🇸 Espanha (ES)</option>
                <option value="MA">🇲🇦 Marrocos (MA)</option>
                <option value="IE">🇮🇪 Irlanda (IE)</option>
                <option value="UK">🇬🇧 Grã-Bretanha (UK)</option>
                <option value="GLOBAL">🌐 Global (Sem restrição)</option>
              </select>
            </div>
          </div>

          <textarea 
            placeholder="Descrição Completa dos Objetivos"
            value={newMission.description}
            className="bg-black/50 border border-white/10 p-3 rounded-lg text-sm sm:col-span-2 min-h-[100px] text-white focus:border-red-500/50 outline-none w-full"
            onChange={(e) => setNewMission({ ...newMission, description: e.target.value })}
            required
          />
          <input
            type="number"
            placeholder="Recompensa em XP"
            value={newMission.rewardXp || ''}
            min={0}
            step={1}
            required
            disabled={isSubmitting}
            className="bg-black/50 border border-white/10 p-3 rounded-lg text-sm text-white focus:border-red-500/50 outline-none w-full disabled:opacity-50"
            onChange={(event) =>
              setNewMission((current) => ({
                ...current,
                rewardXp: Number(event.target.value),
              }))
            }
          />
          <input
            type="number"
            placeholder="Recompensa em Dracmas"
            value={newMission.rewardDracmas || ''}
            min={1}
            step={1}
            required
            disabled={isSubmitting}
            className="bg-black/50 border border-white/10 p-3 rounded-lg text-sm text-white focus:border-red-500/50 outline-none w-full disabled:opacity-50"
            onChange={(event) =>
              setNewMission((current) => ({
                ...current,
                rewardDracmas: Number(event.target.value),
              }))
            }
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="sm:col-span-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 p-3 rounded-lg font-bold uppercase tracking-widest text-white transition-colors flex items-center justify-center gap-2 w-full"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Publicar Missão para o Clã"}
          </button>
        </form>
      )}

      {activeTab === 'users' && (
        <form onSubmit={handleCreateUser} className="space-y-4 max-w-2xl mx-auto w-full">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            <div className="space-y-1.5 w-full">
              <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">Codinome / Nome Completo</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                <input
                  type="text"
                  placeholder="Ex: Otavio Augusto"
                  value={newUser.name}
                  onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                  required
                  className="w-full bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-white h-11 pl-10 outline-none transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5 w-full">
              <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">E-mail de Acesso</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                <input
                  type="email"
                  placeholder="membro@tyto.club"
                  value={newUser.email}
                  onChange={(event) =>
                    setNewUser((currentUser) => ({
                      ...currentUser,
                      email: event.target.value,
                    }))
                  }
                  autoComplete="email"
                  disabled={isSubmitting}
                  required
                  className="w-full bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-white h-11 pl-10 outline-none transition-all disabled:opacity-50"
                />
              </div>
            </div>

          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            <div className="space-y-1.5 w-full">
              <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">
                Senha Provisória (Mín. 6)
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                <input 
                  type="text" 
                  placeholder="Chave de acesso" 
                  value={newUser.password}
                  onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                  required 
                  className="w-full bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm font-mono text-white h-11 pl-10 outline-none transition-all" 
                />
              </div>
            </div>

            <div className="space-y-1.5 w-full">
              <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">
                Nacionalidade
              </label>
              <div className="relative">
                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                <select 
                  value={newUser.nationality}
                  onChange={(e) => setNewUser({...newUser, nationality: e.target.value})}
                  className="w-full bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-slate-200 h-11 pl-10 pr-4 outline-none transition-all appearance-none cursor-pointer"
                >
                  <option value="BR">🇧🇷 Brasil (BR)</option>
                  <option value="US">🇺🇸 Estados Unidos (US)</option>
                  <option value="PT">🇵🇹 Portugal (PT)</option>
                  <option value="ES">🇪🇸 Espanha (ES)</option>
                  <option value="MA">🇲🇦 Marrocos (MA)</option>
                  <option value="IE">🇮🇪 Irlanda (IE)</option>
                  <option value="UK">🇬🇧 Grã-Bretanha (UK)</option>
                  <option value="GLOBAL">🌐 Global (Sem restrição)</option>
                </select>
              </div>
            </div>

          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-gradient-to-r from-red-700 to-red-500 hover:from-red-600 hover:to-red-400 disabled:opacity-50 disabled:cursor-not-allowed p-3 rounded-lg font-black uppercase tracking-widest text-white transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(239,68,68,0.2)]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Criando recruta...
              </>
            ) : (
              'Concluir Ingressão de Recruta'
            )}
          </button>
        </form>
      )}

      {activeTab === 'projects' && (
        <div className="flex flex-col gap-4">
          <div className="bg-black/40 border border-white/5 p-4 rounded-lg">
            <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <FolderPlus className="w-4 h-4 text-red-400" />
              Criar Novo Projeto
            </h4>
            <p className="text-xs text-slate-400 mb-4">
              Registre um novo projeto, atribua membros da equipe e inicialize métricas de telemetria automaticamente.
            </p>
            <button
              type="button"
              onClick={() => setIsCreateProjectModalOpen(true)}
              className="w-full bg-red-600 hover:bg-red-500 p-3 rounded-lg font-bold uppercase tracking-widest text-white transition-colors flex items-center justify-center gap-2"
            >
              <FolderPlus className="w-4 h-4" />
              Abrir Criador de Projetos
            </button>
          </div>
        </div>
      )}

      {/* Create Project Modal */}
      <CreateProjectModal
        isOpen={isCreateProjectModalOpen}
        onClose={() => setIsCreateProjectModalOpen(false)}
        onSuccess={(projectId) => {
          console.log('✓ Projeto criado:', projectId);
          setIsCreateProjectModalOpen(false);
          alert(`✓ Projeto "${projectId}" criado com sucesso!`);
        }}
      />

    </div>
  );
}