'use client'

import React, { useState } from 'react';
import { PlusCircle, Terminal, ShieldCheck, UserPlus, Swords, Mail, Lock, User, Loader2 } from 'lucide-react';
import { collection, addDoc, doc, setDoc } from 'firebase/firestore';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { db, auth } from '../services/firebase';

export default function AdminPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'missions' | 'users'>('missions');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Estado para Missões
  const [newMission, setNewMission] = useState({
    title: '',
    description: '',
    rewardXp: 0,
    rewardDracmas: 0,
    minTier: 'Neófito',
    category: 'Backend'
  });

  // Estado para Novos Usuários
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: ''
  });

  const handleCreateMission = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const missionData = {
      ...newMission,
      rewardXp: Number(newMission.rewardXp) || 0,
      rewardDracmas: Number(newMission.rewardDracmas) || 0,
      createdAt: new Date().toISOString()
    };

    try {
      await addDoc(collection(db, 'missions'), missionData);
      alert("Missão forjada com sucesso!");
      
      setNewMission({
        title: '',
        description: '',
        rewardXp: 0,
        rewardDracmas: 0,
        minTier: 'Neófito',
        category: 'Backend'
      });
      setIsOpen(false);
    } catch (error: any) {
      console.error("Erro detalhado:", error);
      alert(`Falha na forja: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    if (newUser.password.length < 6) {
      alert("A senha do recruta deve ter pelo menos 6 caracteres.");
      setIsSubmitting(false);
      return;
    }

    // Instância secundária para não deslogar o Administrador atual
    let secondaryApp;
    try {
      // Extrai as credenciais diretamente da sua instância principal já existente
      const firebaseConfig = auth.app.options;
      
      // Inicializa um app temporário em background
      secondaryApp = initializeApp(firebaseConfig, "SecondaryAuthInstance");
      const secondaryAuth = getAuth(secondaryApp);

      // 1. Cria a credencial de autenticação no Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(
        secondaryAuth, 
        newUser.email, 
        newUser.password
      );
      const user = userCredential.user;

      // 2. Faz o deslogue imediato da instância temporária
      await signOut(secondaryAuth);

      // 3. Cria o documento base de RPG do usuário na coleção 'users' usando o banco principal
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        name: newUser.name,
        email: newUser.email,
        xp: 0,
        tier: 'Neófito',
        dracmas: 50, // Saldo inicial regulamentado
        createdAt: new Date().toISOString()
      });

      alert(`Recruta ${newUser.name} ingressado no clã com sucesso!`);
      
      // Limpa formulário
      setNewUser({ name: '', email: '', password: '' });
      setIsOpen(false);

    } catch (error: any) {
      console.error("Erro ao registrar membro:", error);
      alert(`Falha no recrutamento: ${error.message}`);
    } finally {
      // Deleta a instância secundária para limpar a memória do navegador
      if (secondaryApp) {
        await deleteApp(secondaryApp);
      }
      setIsSubmitting(false);
    }
  };

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2 bg-red-500/10 border border-red-500/50 text-red-500 rounded-lg font-bold text-xs uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all"
      >
        <ShieldCheck className="w-4 h-4" />
        Painel do Conselheiro
      </button>
    );
  }

  return (
    <div className="w-full p-6 bg-slate-900/90 border border-red-500/30 rounded-xl mb-8 font-sans text-slate-200">
      
      {/* Cabeçalho e Seleção de Abas */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-white/5">
        <div className="flex items-center gap-6">
          <h3 className="text-white font-black uppercase tracking-tighter flex items-center gap-2 text-sm sm:text-base">
            <Terminal className="w-5 h-5 text-red-500" />
            Terminal de Comando
          </h3>
          
          {/* Navegação entre Abas */}
          <div className="flex gap-2 bg-black/40 p-1 rounded-lg border border-white/5">
            <button
              onClick={() => setActiveTab('missions')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-all ${
                activeTab === 'missions' 
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              Missões
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-all ${
                activeTab === 'users' 
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Recrutar
            </button>
          </div>
        </div>
        
        <button onClick={() => setIsOpen(false)} className="text-slate-500 hover:text-white text-xs self-end sm:self-auto font-mono">
          [CLOSE_TERMINAL]
        </button>
      </div>

      {/* CONTEÚDO DA ABA: GERADOR DE MISSÕES */}
      {activeTab === 'missions' && (
        <form onSubmit={handleCreateMission} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input 
            type="text"
            placeholder="Título da Missão"
            value={newMission.title}
            className="bg-black/50 border border-white/10 p-3 rounded-lg text-sm text-white focus:border-red-500/50 outline-none"
            onChange={(e) => setNewMission({...newMission, title: e.target.value})}
            required
          />
          <select 
            value={newMission.minTier}
            className="bg-black/50 border border-white/10 p-3 rounded-lg text-sm text-slate-300 focus:border-red-500/50 outline-none"
            onChange={(e) => setNewMission({...newMission, minTier: e.target.value})}
          >
            <option>Neófito</option>
            <option>Iniciado</option>
            <option>Escriba</option>
            <option>Lorde</option>
          </select>
          <textarea 
            placeholder="Descrição Completa dos Objetivos"
            value={newMission.description}
            className="bg-black/50 border border-white/10 p-3 rounded-lg text-sm md:col-span-2 min-h-[100px] text-white focus:border-red-500/50 outline-none"
            onChange={(e) => setNewMission({...newMission, description: e.target.value})}
            required
          />
          <input 
            type="number" 
            placeholder="Recompensa em XP"
            value={newMission.rewardXp || ''}
            className="bg-black/50 border border-white/10 p-3 rounded-lg text-sm text-white focus:border-red-500/50 outline-none"
            onChange={(e) => setNewMission({...newMission, rewardXp: Number(e.target.value)})}
          />
          <input 
            type="number" 
            placeholder="Recompensa em Dracmas"
            value={newMission.rewardDracmas || ''}
            className="bg-black/50 border border-white/10 p-3 rounded-lg text-sm text-white focus:border-red-500/50 outline-none"
            onChange={(e) => setNewMission({...newMission, rewardDracmas: Number(e.target.value)})}
          />
          <button 
            type="submit" 
            disabled={isSubmitting}
            className="md:col-span-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 p-3 rounded-lg font-bold uppercase tracking-widest text-white transition-colors flex items-center justify-center gap-2"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Publicar Missão para o Clã"}
          </button>
        </form>
      )}

      {/* CONTEÚDO DA ABA: RECRUTAMENTO DE USUÁRIOS */}
      {activeTab === 'users' && (
        <form onSubmit={handleCreateUser} className="space-y-4 max-w-2xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            <div className="space-y-1.5">
              <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">Codinome / Nome Completo</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                <input 
                  type="text" 
                  placeholder="Ex: Otavio Augusto" 
                  value={newUser.name}
                  onChange={(e) => setNewUser({...newUser, name: e.target.value})}
                  required 
                  className="w-full bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-white h-11 pl-10 outline-none transition-all" 
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">E-mail de Acesso</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                <input 
                  type="email" 
                  placeholder="membro@tyto.club" 
                  value={newUser.email}
                  onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                  required 
                  className="w-full bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-white h-11 pl-10 outline-none transition-all" 
                />
              </div>
            </div>

          </div>

          <div className="space-y-1.5">
            <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">Senha Provisória (Mínimo 6 dígitos)</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <input 
                type="text" 
                placeholder="Insira a chave de acesso inicial" 
                value={newUser.password}
                onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                required 
                className="w-full bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm font-mono text-white h-11 pl-10 outline-none transition-all" 
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={isSubmitting}
            className="w-full bg-gradient-to-r from-red-700 to-red-500 hover:from-red-600 hover:to-red-400 disabled:opacity-50 p-3 rounded-lg font-black uppercase tracking-widest text-white transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(239,68,68,0.2)]"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Concluir Ingressão de Recruta"}
          </button>
        </form>
      )}

    </div>
  );
}
