import React, { useState } from 'react';
import { PlusCircle, Terminal, ShieldCheck } from 'lucide-react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../services/firebase';


export default function AdminPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [newMission, setNewMission] = useState({
    title: '',
    description: '',
    rewardXp: 0,
    rewardDracmas: 0,
    minTier: 'Neófito',
    category: 'Backend'
  });

  const handleCreateMission = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Garantir que os números sejam números e campos não sejam nulos
    const missionData = {
      ...newMission,
      rewardXp: Number(newMission.rewardXp) || 0,
      rewardDracmas: Number(newMission.rewardDracmas) || 0,
      createdAt: new Date().toISOString()
    };

    try {
      await addDoc(collection(db, 'missions'), missionData);
      alert("Missão forjada com sucesso!");
      
      // Resetar o formulário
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
    <div className="w-full p-6 bg-slate-900/90 border border-red-500/30 rounded-xl mb-8">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-white font-black uppercase tracking-tighter flex items-center gap-2">
          <Terminal className="w-5 h-5 text-red-500" />
          Gerador de Missões
        </h3>
        <button onClick={() => setIsOpen(false)} className="text-slate-500 hover:text-white text-xs">CLOSE</button>
      </div>

      <form onSubmit={handleCreateMission} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <input 
          placeholder="Mission Title"
          className="bg-black/50 border border-white/10 p-3 rounded-lg text-sm"
          onChange={(e) => setNewMission({...newMission, title: e.target.value})}
          required
        />
        <select 
          className="bg-black/50 border border-white/10 p-3 rounded-lg text-sm"
          onChange={(e) => setNewMission({...newMission, minTier: e.target.value})}
        >
          <option>Neófito</option>
          <option>Iniciado</option>
          <option>Escriba</option>
          <option>Lorde</option>
        </select>
        <textarea 
          placeholder="Full Description"
          className="bg-black/50 border border-white/10 p-3 rounded-lg text-sm md:col-span-2"
          onChange={(e) => setNewMission({...newMission, description: e.target.value})}
          required
        />
        <input 
          type="number" placeholder="XP Reward"
          className="bg-black/50 border border-white/10 p-3 rounded-lg text-sm"
          onChange={(e) => setNewMission({...newMission, rewardXp: Number(e.target.value)})}
        />
        <input 
          type="number" placeholder="Dracmas Reward"
          className="bg-black/50 border border-white/10 p-3 rounded-lg text-sm"
          onChange={(e) => setNewMission({...newMission, rewardDracmas: Number(e.target.value)})}
        />
        <button type="submit" className="md:col-span-2 bg-red-600 hover:bg-red-500 p-3 rounded-lg font-bold uppercase tracking-widest text-white transition-colors">
          Publish Mission to Clan
        </button>
      </form>
    </div>
  );
}
