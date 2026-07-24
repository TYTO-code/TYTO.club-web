'use client'

import React, { useState } from 'react';
import {
  Terminal,
  ShieldCheck,
  UserPlus,
  Swords,
  Mail,
  Lock,
  User,
  Loader2,
  FolderPlus,
} from 'lucide-react';
import { createUserByAdmin } from '../services/userService';
import {
  createMissionWithRewardPool,
  type CreateMissionInput,
} from '../services/missionService';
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
    category: 'Backend'
  });

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: ''
  });

  const handleCreateMission = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const title =
      newMission.title.trim();

    const description =
      newMission.description.trim();

    const rewardXp =
      Number(newMission.rewardXp);

    const rewardDracmas =
      Number(newMission.rewardDracmas);

    if (!title) {
      alert('Informe o título da missão.');
      return;
    }

    if (!description) {
      alert('Informe a descrição da missão.');
      return;
    }

    if (
      !Number.isInteger(rewardXp) ||
      rewardXp < 0
    ) {
      alert(
        'A recompensa em XP deve ser um número inteiro maior ou igual a zero.'
      );
      return;
    }

    if (
      !Number.isInteger(rewardDracmas) ||
      rewardDracmas < 1
    ) {
      alert(
        'A recompensa em Dracmas deve ser um número inteiro maior que zero.'
      );
      return;
    }

    const missionData:
      CreateMissionInput = {
      title,
      description,
      category:
        newMission.category,
      minTier:
        newMission.minTier,
      rewardXp,
      rewardDracmas,

      // O AdminPanel publica missões gerais.
      scope: 'public',
    };

    setIsSubmitting(true);

    try {
     const result =
      await createMissionWithRewardPool(
        missionData
      );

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
      });

    } catch (error) {
      console.error(
        'Erro ao criar missão:',
        error
      );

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
        newUser.password
      );

      alert(`Recruta ${createdUser.name} ingressado com sucesso!`);

      setNewUser({
        name: '',
        email: '',
        password: '',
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
          <input
            type="text"
            placeholder="Título da Missão"
            value={newMission.title}
            className="bg-black/50 border border-white/10 p-3 rounded-lg text-sm text-white focus:border-red-500/50 outline-none w-full"
            onChange={(e) => setNewMission({ ...newMission, title: e.target.value })}
            required
          />

          <select
            value={newMission.minTier}
            className="bg-black/50 border border-white/10 p-3 rounded-lg text-sm text-slate-300 focus:border-red-500/50 outline-none w-full"
            onChange={(event) =>
              setNewMission((current) => ({
                ...current,
                minTier:
                  event.target.value,
              }))
            }
          >
            <option value="Neófito">
              Neófito
            </option>

            <option value="Escudeiro">
              Escudeiro
            </option>

            <option value="Armeiro">
              Armeiro
            </option>

            <option value="Mestre de Armas">
              Mestre de Armas
            </option>

            <option value="Desafiante">
              Desafiante
            </option>

            <option value="Oficial">
              Oficial
            </option>

            <option value="Centurião">
              Centurião
            </option>

            <option value="Comandante de Linha">
              Comandante de Linha
            </option>

            <option value="Elite">
              Elite
            </option>

            <option value="Barão">
              Barão
            </option>

            <option value="Senhor da Guerra">
              Senhor da Guerra
            </option>

            <option value="Suserano">
              Suserano
            </option>

            <option value="Monarca">
              Monarca
            </option>

            <option value="Dominador">
              Dominador
            </option>
          </select>

          <div className="sm:col-span-2 flex flex-col gap-1.5">
            <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">Categoria do Objetivo</label>
            <select
              value={newMission.category}
              className="bg-black/50 border border-white/10 p-3 rounded-lg text-sm text-slate-300 focus:border-red-500/50 outline-none w-full"
              onChange={(e) => setNewMission({ ...newMission, category: e.target.value })}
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
                rewardXp:
                  Number(event.target.value),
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
                rewardDracmas:
                  Number(event.target.value),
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

          <div className="space-y-1.5 w-full">
            <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">Senha Provisória (Mínimo 6 dígitos)</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <input
                type="text"
                placeholder="Insira a chave de acesso inicial"
                value={newUser.password}
                onChange={(event) =>
                  setNewUser((currentUser) => ({
                    ...currentUser,
                    password: event.target.value,
                  }))
                }
                autoComplete="new-password"
                minLength={6}
                disabled={isSubmitting}
                required
                className="w-full bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm font-mono text-white h-11 pl-10 outline-none transition-all disabled:opacity-50"
              />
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
