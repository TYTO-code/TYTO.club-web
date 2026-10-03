'use client';

import React, { useState } from 'react';
import { createUserByAdmin } from '../services/userService';
import {
  createMissionWithRewardPool,
  type CreateMissionInput,
} from '../services/missionService';
import { Terminal, ShieldCheck, UserPlus, Swords, Mail, Lock, User, Loader2, FolderPlus, Globe, Store, Ban, Gavel, Building2, Coins, LineChart } from 'lucide-react';
import CreateProjectModal from './CreateProjectModal';
import CMTPanel from './CMTPanel';
import CMTVisibilityDashboard from './cmt-dashboard/CMTVisibilityDashboard';
import EmailBroadcastPanel from './EmailBroadcastPanel';
import { MISSION_CATEGORIES_LIST } from '../constants/registry';
import { COUNTRY_OPTIONS } from '../constants/countries';
import { useAlertModal } from './AlertModalProvider';
import { db } from '../services/firebase';
import { doc, updateDoc, collection, query, where, onSnapshot, getDoc, getDocs } from 'firebase/firestore';
import { auth } from '../services/firebase';
import { castDisputeVote } from '../services/disputeService';
import { useMyDisputes } from '../hooks/useMyDisputes';
import { useCountryMemberCounts } from '../hooks/useCountryMemberCounts';
import { calculateCouncilSeats } from '../utils/councilFormulas';
import { usePolisList } from '../hooks/usePolisList';
import { createPolis } from '../services/polisService';
import { revokeLegacyAdmin } from '../services/conselhoService';
import { openElection } from '../services/eleicaoApiService';
import { addDays } from '../utils/loanEngine';
import PolisBudgetApprovalQueue from './PolisBudgetApprovalQueue';
import PolisMediationContestQueue from './PolisMediationContestQueue';
import PolisCouncilRequestApprovalQueue from './PolisCouncilRequestApprovalQueue';
import VacanciaTotalPanel from './council/VacanciaTotalPanel';
import MetropoleAssignmentPanel from './council/MetropoleAssignmentPanel';

export default function AdminPanel() {
  const { showAlert, showConfirm } = useAlertModal();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'missions' | 'users' | 'projects' | 'suspended' | 'council' | 'cmt' | 'cmt-dashboard' | 'email'>('missions');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCreateProjectModalOpen, setIsCreateProjectModalOpen] = useState(false);

  const [suspendedUsers, setSuspendedUsers] = useState<Array<{ id: string; name?: string; email?: string; dracmas?: number; suspendedReason?: string | null }>>([]);
  const { disputes: pendingDisputes, loading: disputesLoading } = useMyDisputes(activeTab === 'council' ? auth.currentUser?.uid : undefined);
  const [votingDisputeId, setVotingDisputeId] = useState<string | null>(null);
  const { counts: countryMemberCounts, loading: loadingCountryCounts } = useCountryMemberCounts();
  const { polisList, loading: loadingPolis } = usePolisList();
  const [newPolisName, setNewPolisName] = useState('');
  const [newPolisCountry, setNewPolisCountry] = useState('BR');
  const [isCreatingPolis, setIsCreatingPolis] = useState(false);
  const [myConselheiroStatus, setMyConselheiroStatus] = useState<{ conselheiro: boolean; countryCode?: string } | null>(null);
  const [legacyAdmins, setLegacyAdmins] = useState<Array<{ id: string; name?: string; email?: string }>>([]);
  const [loadingLegacyAdmins, setLoadingLegacyAdmins] = useState(false);
  const [revokingLegacyId, setRevokingLegacyId] = useState<string | null>(null);
  const [conselheiroCounts, setConselheiroCounts] = useState<Record<string, number>>({});
  const [openingElectionId, setOpeningElectionId] = useState<string | null>(null);

  React.useEffect(() => {
    if (activeTab !== 'suspended') return;

    const suspendedQuery = query(collection(db, 'users'), where('suspended', '==', true));
    const unsubscribe = onSnapshot(suspendedQuery, (snapshot) => {
      setSuspendedUsers(snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() })));
    });

    return () => unsubscribe();
  }, [activeTab]);

  React.useEffect(() => {
    if (activeTab !== 'council' || !auth.currentUser) return;

    let cancelled = false;
    const currentUid = auth.currentUser.uid;

    getDoc(doc(db, 'users', currentUid)).then((snap) => {
      if (cancelled) return;
      setMyConselheiroStatus({
        conselheiro: snap.data()?.conselheiro === true,
        countryCode: snap.data()?.countryCode,
      });
    });

    setLoadingLegacyAdmins(true);
    (async () => {
      try {
        const [adminsSnap, conselheirosSnap] = await Promise.all([
          getDocs(query(collection(db, 'users'), where('admin', '==', true))),
          getDocs(query(collection(db, 'users'), where('conselheiro', '==', true))),
        ]);

        const conselheiroUids = new Set(conselheirosSnap.docs.map((d) => d.id));
        const legacyDocs = adminsSnap.docs.filter((d) => !conselheiroUids.has(d.id));

        const counts: Record<string, number> = {};
        conselheirosSnap.docs.forEach((d) => {
          const cc = d.data()?.countryCode;
          if (cc) counts[cc] = (counts[cc] ?? 0) + 1;
        });

        if (!cancelled) {
          setLegacyAdmins(
            legacyDocs.map((docSnap) => ({
              id: docSnap.id,
              name: docSnap.data()?.name,
              email: docSnap.data()?.email,
            }))
          );
          setConselheiroCounts(counts);
        }
      } catch (error) {
        console.error('Erro ao auditar admins sem vínculo de Conselheiro:', error);
      } finally {
        if (!cancelled) setLoadingLegacyAdmins(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeTab]);

  const [newMission, setNewMission] = useState({
    title: '',
    description: '',
    rewardXp: 0,
    rewardDracmas: 0,
    minTier: 'Neófito',
    category: 'Web',
    subcategory: '',
    targetCountry: 'BR'
  });

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: '',
    nationality: 'BR',
    accountType: 'member' as 'member' | 'merchant'
  });

  const handleCreateMission = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const title = newMission.title.trim();
    const description = newMission.description.trim();
    const rewardXp = Number(newMission.rewardXp);
    const rewardDracmas = Number(newMission.rewardDracmas);

    if (!title || !description) {
      showAlert('Preencha o título e a descrição da missão.', { type: 'warning' });
      return;
    }

    if (!Number.isInteger(rewardXp) || rewardXp < 0) {
      showAlert('A recompensa em XP deve ser maior ou igual a zero.', { type: 'warning' });
      return;
    }

    if (!Number.isInteger(rewardDracmas) || rewardDracmas < 1) {
      showAlert('A recompensa em Dracmas deve ser maior que zero.', { type: 'warning' });
      return;
    }

    const missionData: CreateMissionInput & { targetCountry?: string } = {
      title,
      description,
      category: newMission.category,
      ...(newMission.subcategory ? { subcategory: newMission.subcategory } : {}),
      minTier: newMission.minTier,
      rewardXp,
      rewardDracmas,
      scope: 'public',
      targetCountry: newMission.targetCountry,
    };

    setIsSubmitting(true);

    try {
      const result = await createMissionWithRewardPool(missionData);

      showAlert(
        `Missão criada com sucesso!\n` +
        `Dracmas reservados: ${result.rewardDracmas}\n` +
        `Saldo restante: ${result.remainingBalance}`,
        { type: 'success' }
      );

      setNewMission({
        title: '',
        description: '',
        rewardXp: 0,
        rewardDracmas: 0,
        minTier: 'Neófito',
        category: 'Web',
        subcategory: '',
        targetCountry: 'BR'
      });
    } catch (error) {
      console.error('Erro ao criar missão:', error);
      showAlert(error instanceof Error ? error.message : 'Falha ao criar missão.', { type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateUser = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalizedName = newUser.name.trim();
    const normalizedEmail = newUser.email.trim().toLowerCase();

    if (!normalizedName || !normalizedEmail) {
      showAlert('Informe o nome e e-mail do recruta.', { type: 'warning' });
      return;
    }

    if (newUser.password.length < 6) {
      showAlert('A senha provisória deve ter pelo menos 6 caracteres.', { type: 'warning' });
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

      if (newUser.accountType === 'merchant') {
        await updateDoc(doc(db, 'users', createdUser.uid), { accountType: 'merchant' });
      }

      showAlert(`${newUser.accountType === 'merchant' ? 'Mercador' : 'Recruta'} ${createdUser.name} ingressado com sucesso!`, { type: 'success' });

      setNewUser({
        name: '',
        email: '',
        password: '',
        role: '',
        nationality: 'BR',
        accountType: 'member'
      });
    } catch (error) {
      console.error('Erro ao criar usuário:', error);
      showAlert(error instanceof Error ? error.message : 'Falha ao criar usuário.', { type: 'error' });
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
        Painel Administrativo
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="absolute inset-0 -z-10" onClick={() => setIsOpen(false)} />

      <div className="w-full max-w-6xl max-h-[90vh] overflow-y-auto p-4 sm:p-6 bg-slate-900/90 border border-red-500/30 rounded-2xl shadow-2xl font-sans text-slate-200">
      <div className="flex flex-col gap-4 mb-6 pb-4 border-b border-white/5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6 w-full sm:w-auto">
          <h3 className="text-white font-black uppercase tracking-tighter flex items-center gap-2 text-sm sm:text-base whitespace-nowrap">
            <Terminal className="w-5 h-5 text-red-500" />
            Terminal de Comando
          </h3>

          <div className="flex gap-1 bg-black/40 p-1 rounded-lg border border-white/5 w-full sm:w-auto overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('missions')}
              className={`shrink-0 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                activeTab === 'missions'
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
              className={`shrink-0 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                activeTab === 'users'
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
              className={`shrink-0 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                activeTab === 'projects'
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FolderPlus className="w-3.5 h-3.5" />
              Projetos
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('suspended')}
              className={`shrink-0 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                activeTab === 'suspended'
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Ban className="w-3.5 h-3.5" />
              Suspensos
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('council')}
              className={`shrink-0 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                activeTab === 'council'
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Gavel className="w-3.5 h-3.5" />
              Conselho
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cmt')}
              className={`shrink-0 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                activeTab === 'cmt'
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Coins className="w-3.5 h-3.5" />
              CMT
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cmt-dashboard')}
              className={`shrink-0 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                activeTab === 'cmt-dashboard'
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <LineChart className="w-3.5 h-3.5" />
              Visibilidade
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('email')}
              className={`shrink-0 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                activeTab === 'email'
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              Comunicado
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="text-slate-500 hover:text-white text-xs font-mono self-end sm:self-auto shrink-0"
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
              <option value="Neófito">Neófito (50 XP)</option>
              <option value="Escudeiro">Escudeiro (200 XP)</option>
              <option value="Armeiro">Armeiro (800 XP)</option>
              <option value="Veterano">Veterano (3.200 XP)</option>
              <option value="Mestre de Armas">Mestre de Armas (12.800 XP)</option>
              <option value="Desafiante Legionário">Desafiante Legionário (51.200 XP)</option>
              <option value="Oficial">Oficial (204.800 XP)</option>
              <option value="Centurião">Centurião (819.200 XP)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5 w-full">
            <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">Categoria do Objetivo</label>
            <select
              value={newMission.category}
              className="bg-black/50 border border-white/10 p-3 rounded-lg text-sm text-slate-300 focus:border-red-500/50 outline-none w-full h-11"
              onChange={(e) => setNewMission({...newMission, category: e.target.value, subcategory: ''})}
            >
              {MISSION_CATEGORIES_LIST.map((option) => (
                <option key={option.id} value={option.id}>{option.label}</option>
              ))}
            </select>
          </div>

          {(() => {
            const activeSubcategories = MISSION_CATEGORIES_LIST.find(
              (option) => option.id === newMission.category
            )?.subcategories ?? [];

            if (activeSubcategories.length === 0) return null;

            return (
              <div className="flex flex-col gap-1.5 w-full">
                <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">Subcategoria</label>
                <select
                  value={newMission.subcategory}
                  className="bg-black/50 border border-white/10 p-3 rounded-lg text-sm text-slate-300 focus:border-red-500/50 outline-none w-full h-11"
                  onChange={(e) => setNewMission({...newMission, subcategory: e.target.value})}
                >
                  <option value="">Subcategoria (opcional)</option>
                  {activeSubcategories.map((option) => (
                    <option key={option.id} value={option.id}>{option.label}</option>
                  ))}
                </select>
              </div>
            );
          })()}

          <div className="flex flex-col gap-1.5 w-full">
            <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">Nacionalidade Alvo</label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <select 
                value={newMission.targetCountry}
                onChange={(e) => setNewMission({...newMission, targetCountry: e.target.value})}
                className="w-full bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-slate-300 h-11 pl-10 pr-4 outline-none transition-all appearance-none cursor-pointer"
              >
                {COUNTRY_OPTIONS.map((option) => (
                  <option key={option.code} value={option.code}>{option.label}</option>
                ))}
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
          <div className="space-y-1.5 w-full">
            <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">Tipo de Conta</label>
            <div className="flex gap-2 bg-black/40 p-1 rounded-lg border border-white/10">
              <button
                type="button"
                onClick={() => setNewUser({ ...newUser, accountType: 'member' })}
                className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-bold uppercase tracking-wider transition-all ${
                  newUser.accountType === 'member'
                    ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                Membro
              </button>
              <button
                type="button"
                onClick={() => setNewUser({ ...newUser, accountType: 'merchant' })}
                className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-bold uppercase tracking-wider transition-all ${
                  newUser.accountType === 'merchant'
                    ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                Mercador
              </button>
            </div>
          </div>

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
                  {COUNTRY_OPTIONS.map((option) => (
                    <option key={option.code} value={option.code}>{option.label}</option>
                  ))}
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

      {activeTab === 'email' && <EmailBroadcastPanel />}

      {activeTab === 'suspended' && (
        <div className="flex flex-col gap-3">
          {suspendedUsers.length === 0 ? (
            <p className="text-sm text-slate-500 font-mono text-center py-8">Nenhuma conta suspensa no momento.</p>
          ) : (
            suspendedUsers.map((suspendedUser) => (
              <div key={suspendedUser.id} className="flex items-center justify-between gap-4 bg-black/30 border border-white/5 rounded-lg p-4">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">{suspendedUser.name || suspendedUser.email}</p>
                  <p className="text-xs text-rose-400 font-mono">
                    Saldo: {suspendedUser.dracmas ?? 0} Ð
                    {suspendedUser.suspendedReason === 'negative_balance' && ' · saldo negativo'}
                    {suspendedUser.suspendedReason === 'loan_default' && ' · empréstimo inadimplente (reativa sozinha ao quitar)'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const confirmed = await showConfirm(
                      `Reativar a conta de ${suspendedUser.name || suspendedUser.email}?`,
                      { confirmLabel: 'Reativar' }
                    );
                    if (!confirmed) return;

                    try {
                      await updateDoc(doc(db, 'users', suspendedUser.id), {
                        suspended: false,
                        suspendedAt: null,
                        suspendedReason: null,
                        reactivatedAt: new Date().toISOString(),
                        reactivatedBy: auth.currentUser?.uid ?? null,
                      });
                      showAlert('Conta reativada com sucesso.', { type: 'success' });
                    } catch (error) {
                      console.error('Erro ao reativar conta:', error);
                      showAlert('Não foi possível reativar a conta.', { type: 'error' });
                    }
                  }}
                  className="shrink-0 bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors"
                >
                  Reativar
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'council' && (
        <div className="flex flex-col gap-6">
          <VacanciaTotalPanel />
          <MetropoleAssignmentPanel />

          <div className="bg-black/40 border border-white/5 p-4 rounded-lg">
            <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <Globe className="w-4 h-4 text-red-400" />
              Composição do Conselho Nacional (Art. III)
            </h4>
            {loadingCountryCounts ? (
              <p className="text-sm text-slate-500 font-mono">Carregando...</p>
            ) : Object.keys(countryMemberCounts).length === 0 ? (
              <p className="text-sm text-slate-500 font-mono">Nenhum membro com país definido ainda.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[10px] uppercase tracking-widest text-slate-500 border-b border-white/10">
                      <th className="py-2 pr-4 font-bold">País</th>
                      <th className="py-2 pr-4 font-bold">Membros ativos</th>
                      <th className="py-2 pr-4 font-bold">Assentos (⌈membros ÷ 10⌉)</th>
                      <th className="py-2 pr-4 font-bold">Conselheiros assentados</th>
                      <th className="py-2 pr-4 font-bold">Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(countryMemberCounts)
                      .sort(([, a], [, b]) => b - a)
                      .map(([code, count]) => {
                        const seats = calculateCouncilSeats(count);
                        const seated = conselheiroCounts[code] ?? 0;
                        const hasVacancy = seats > seated;
                        return (
                          <tr key={code} className="border-b border-white/5 last:border-0">
                            <td className="py-2 pr-4 text-slate-200 font-bold">
                              {COUNTRY_OPTIONS.find((option) => option.code === code)?.label ?? code}
                            </td>
                            <td className="py-2 pr-4 font-mono text-slate-300">{count}</td>
                            <td className="py-2 pr-4 font-mono text-red-400 font-bold">{seats}</td>
                            <td className="py-2 pr-4 font-mono text-slate-300">{seated}</td>
                            <td className="py-2 pr-4">
                              {hasVacancy && (
                                <button
                                  type="button"
                                  disabled={openingElectionId === `conselho-${code}`}
                                  onClick={async () => {
                                    if (!auth.currentUser) return;
                                    setOpeningElectionId(`conselho-${code}`);
                                    try {
                                      await openElection({
                                        type: 'CONSELHO',
                                        reinoId: code,
                                        openedByMemberId: auth.currentUser.uid,
                                        firstRoundDeadline: addDays(new Date(), 7).toISOString(),
                                      });
                                      showAlert('Eleição de Conselheiro aberta.', { type: 'success' });
                                    } catch (error) {
                                      showAlert(error instanceof Error ? error.message : 'Não foi possível abrir a eleição.', { type: 'error' });
                                    } finally {
                                      setOpeningElectionId(null);
                                    }
                                  }}
                                  className="bg-red-600 hover:bg-red-500 disabled:opacity-50 px-3 py-1 rounded-md font-bold uppercase tracking-widest text-white text-[10px] transition-colors"
                                >
                                  Abrir eleição
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <PolisBudgetApprovalQueue approverUid={auth.currentUser?.uid} />
          <PolisCouncilRequestApprovalQueue decidedByUid={auth.currentUser?.uid} />
          <PolisMediationContestQueue decidedByUid={auth.currentUser?.uid} />

          <div className="bg-black/40 border border-white/5 p-4 rounded-lg">
            <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-red-400" />
              Polis (Art. I / Art. V)
            </h4>
            <p className="text-xs text-slate-500 mb-4">
              Cidades dentro de um país. A criação continua restrita a admins; o Tribuno de cada uma é
              decidido por eleição dos Conselheiros do país (Art. V) - ver "abrir eleição" abaixo, ou a
              página Eleições.
            </p>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const name = newPolisName.trim();
                if (!name) {
                  showAlert('Informe o nome da Polis.', { type: 'warning' });
                  return;
                }

                setIsCreatingPolis(true);
                try {
                  await createPolis(name, newPolisCountry);
                  setNewPolisName('');
                  showAlert('Polis criada com sucesso.', { type: 'success' });
                } catch (error) {
                  console.error('Erro ao criar Polis:', error);
                  showAlert('Não foi possível criar a Polis.', { type: 'error' });
                } finally {
                  setIsCreatingPolis(false);
                }
              }}
              className="flex flex-col sm:flex-row gap-3 mb-5"
            >
              <input
                type="text"
                placeholder="Nome da Polis (ex: São Paulo)"
                value={newPolisName}
                onChange={(e) => setNewPolisName(e.target.value)}
                disabled={isCreatingPolis}
                className="flex-1 bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-white h-11 px-3 outline-none transition-all disabled:opacity-50"
              />
              <select
                value={newPolisCountry}
                onChange={(e) => setNewPolisCountry(e.target.value)}
                disabled={isCreatingPolis}
                className="bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-slate-200 h-11 px-3 outline-none transition-all cursor-pointer disabled:opacity-50"
              >
                {COUNTRY_OPTIONS.filter((option) => option.code !== 'GLOBAL').map((option) => (
                  <option key={option.code} value={option.code}>{option.label}</option>
                ))}
              </select>
              <button
                type="submit"
                disabled={isCreatingPolis}
                className="bg-red-600 hover:bg-red-500 disabled:opacity-50 px-5 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center justify-center gap-2"
              >
                {isCreatingPolis ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Criar'}
              </button>
            </form>

            {loadingPolis ? (
              <p className="text-sm text-slate-500 font-mono">Carregando...</p>
            ) : polisList.length === 0 ? (
              <p className="text-sm text-slate-500 font-mono">Nenhuma Polis cadastrada ainda.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {COUNTRY_OPTIONS.filter((option) => option.code !== 'GLOBAL').map((country) => {
                  const countryPolis = polisList.filter((polis) => polis.countryCode === country.code);
                  if (countryPolis.length === 0) return null;

                  return (
                    <div key={country.code} className="bg-black/20 border border-white/5 rounded-lg p-3">
                      <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">{country.label}</p>
                      <div className="flex flex-wrap gap-2">
                        {countryPolis.map((polis) => (
                          <span
                            key={polis.id}
                            className="flex items-center gap-2 text-xs font-bold text-slate-200 bg-slate-800/60 px-3 py-1.5 rounded-full border border-white/10"
                          >
                            {polis.name}
                            {!polis.tribunoUid && (
                              <button
                                type="button"
                                disabled={openingElectionId === `tribuno-${polis.id}`}
                                onClick={async () => {
                                  if (!auth.currentUser) return;
                                  setOpeningElectionId(`tribuno-${polis.id}`);
                                  try {
                                    await openElection({
                                      type: 'TRIBUNO',
                                      polisId: polis.id,
                                      reinoId: polis.countryCode,
                                      openedByMemberId: auth.currentUser.uid,
                                      firstRoundDeadline: addDays(new Date(), 7).toISOString(),
                                    });
                                    showAlert('Eleição de Tribuno aberta.', { type: 'success' });
                                  } catch (error) {
                                    showAlert(error instanceof Error ? error.message : 'Não foi possível abrir a eleição.', { type: 'error' });
                                  } finally {
                                    setOpeningElectionId(null);
                                  }
                                }}
                                className="text-red-400 font-normal underline decoration-dotted hover:text-red-300 disabled:opacity-50"
                              >
                                sem Tribuno · abrir eleição
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-black/40 border border-white/5 p-4 rounded-lg">
            <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <Globe className="w-4 h-4 text-red-400" />
              Meu Status de Conselheiro
            </h4>
            <p className="text-xs text-slate-500 mb-3">
              Não é mais autoatribuível - só vira Conselheiro (e, com isso, admin) quem for
              concedido por um admin existente em Membros, Art. III.
            </p>
            {myConselheiroStatus === null ? (
              <p className="text-sm text-slate-500 font-mono">Carregando...</p>
            ) : myConselheiroStatus.conselheiro ? (
              <p className="text-sm text-emerald-400 font-mono">
                Você é Conselheiro - país: {COUNTRY_OPTIONS.find((o) => o.code === myConselheiroStatus.countryCode)?.label ?? myConselheiroStatus.countryCode ?? '-'}
              </p>
            ) : (
              <p className="text-sm text-slate-500 font-mono">Você não é Conselheiro.</p>
            )}
          </div>

          <div className="bg-black/40 border border-amber-500/20 p-4 rounded-lg">
            <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <Ban className="w-4 h-4 text-amber-400" />
              Admins sem vínculo de Conselheiro
            </h4>
            <p className="text-xs text-slate-500 mb-4">
              Contas com acesso de admin de antes desta regra existir, sem `conselheiro == true`
              correspondente. Revise e revogue as que não deveriam mais ter acesso.
            </p>
            {loadingLegacyAdmins ? (
              <p className="text-sm text-slate-500 font-mono">Carregando...</p>
            ) : legacyAdmins.length === 0 ? (
              <p className="text-sm text-emerald-400 font-mono">Nenhuma - todos os admins atuais são Conselheiros.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {legacyAdmins.map((admin) => {
                  const isSelf = admin.id === auth.currentUser?.uid;
                  return (
                    <div key={admin.id} className="flex items-center justify-between gap-3 bg-black/30 border border-white/5 rounded-lg p-3">
                      <p className="text-sm text-slate-200 truncate">
                        {admin.name || admin.email || admin.id}
                        {isSelf && <span className="text-slate-500"> (você)</span>}
                      </p>
                      <button
                        type="button"
                        disabled={revokingLegacyId === admin.id || isSelf}
                        title={isSelf ? 'Conceda Conselheiro a outra pessoa antes de revogar seu próprio acesso.' : undefined}
                        onClick={async () => {
                          const confirmed = await showConfirm(
                            `Revogar o acesso de admin de ${admin.name || admin.email || admin.id}?`,
                            { confirmLabel: 'Revogar', tone: 'danger' }
                          );
                          if (!confirmed) return;

                          setRevokingLegacyId(admin.id);
                          try {
                            await revokeLegacyAdmin(admin.id);
                            setLegacyAdmins((current) => current.filter((item) => item.id !== admin.id));
                            showAlert('Acesso de admin revogado.', { type: 'success' });
                          } catch (error) {
                            console.error('Erro ao revogar admin legado:', error);
                            showAlert('Não foi possível revogar o acesso.', { type: 'error' });
                          } finally {
                            setRevokingLegacyId(null);
                          }
                        }}
                        className="shrink-0 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors"
                      >
                        Revogar
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <Gavel className="w-4 h-4 text-red-400" />
              Contestações Pendentes
            </h4>

            {disputesLoading ? (
              <p className="text-sm text-slate-500 font-mono text-center py-8">Carregando...</p>
            ) : pendingDisputes.length === 0 ? (
              <p className="text-sm text-slate-500 font-mono text-center py-8">Nenhuma contestação pendente para o seu escopo.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {pendingDisputes.map((dispute) => (
                  <div key={dispute.id} className="bg-black/30 border border-white/5 rounded-lg p-4">
                    <p className="text-sm font-bold text-white">{dispute.missionTitle}</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Concluída por <span className="font-bold text-slate-200">{dispute.accusedName}</span>, contestada por{' '}
                      <span className="font-bold text-slate-200">{dispute.raisedByName}</span>
                    </p>
                    {dispute.reason && (
                      <p className="text-xs text-slate-500 italic mt-2">"{dispute.reason}"</p>
                    )}
                    <div className="flex gap-2 mt-4">
                      <button
                        type="button"
                        disabled={votingDisputeId === dispute.id}
                        onClick={async () => {
                          const confirmed = await showConfirm(
                            'Confirma que a missão NÃO foi concluída de fato e deve ser revertida?',
                            { confirmLabel: 'Concordo', tone: 'danger' }
                          );
                          if (!confirmed || !auth.currentUser) return;

                          setVotingDisputeId(dispute.id);
                          try {
                            await castDisputeVote(dispute.id, auth.currentUser.uid, 'uphold');
                          } catch (error) {
                            console.error('Erro ao votar na disputa:', error);
                            showAlert('Não foi possível registrar seu voto.', { type: 'error' });
                          } finally {
                            setVotingDisputeId(null);
                          }
                        }}
                        className="flex-1 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors"
                      >
                        Concordo (reverter)
                      </button>
                      <button
                        type="button"
                        disabled={votingDisputeId === dispute.id}
                        onClick={async () => {
                          if (!auth.currentUser) return;
                          setVotingDisputeId(dispute.id);
                          try {
                            await castDisputeVote(dispute.id, auth.currentUser.uid, 'dismiss');
                          } catch (error) {
                            console.error('Erro ao votar na disputa:', error);
                            showAlert('Não foi possível registrar seu voto.', { type: 'error' });
                          } finally {
                            setVotingDisputeId(null);
                          }
                        }}
                        className="flex-1 bg-white/5 hover:bg-white/10 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-slate-200 text-xs transition-colors border border-white/10"
                      >
                        Discordo (manter)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'cmt' && <CMTPanel />}
      {activeTab === 'cmt-dashboard' && <CMTVisibilityDashboard />}

      <CreateProjectModal
        isOpen={isCreateProjectModalOpen}
        onClose={() => setIsCreateProjectModalOpen(false)}
        onSuccess={(projectId) => {
          setIsCreateProjectModalOpen(false);
          showAlert(`Projeto "${projectId}" criado com sucesso!`, { type: 'success' });
        }}
      />
      </div>
    </div>
  );
}