'use client'

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { X, GitBranch } from 'lucide-react';

export default function EditProfileModal({ isOpen, onClose, userData, userId }: any) {
  const [name, setName] = useState(userData?.name || '');
  const [photoUrl, setPhotoUrl] = useState(userData?.photoUrl || '');
  const [githubUrl, setGithubUrl] = useState(userData?.githubUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState(userData?.linkedinUrl || '');
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Trava o scroll da página principal ao abrir o modal
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    // Restaura o scroll caso o componente seja desmontado inesperadamente
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  useEffect(() => {
    setMounted(true);
    if (userData) {
      setName(userData.name || '');
      setPhotoUrl(userData.photoUrl || '');
      setGithubUrl(userData.githubUrl || '');
      setLinkedinUrl(userData.linkedinUrl || '');
    }
  }, [userData]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    
    setLoading(true);
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        name,
        photoUrl,
        githubUrl: githubUrl.trim(),
        linkedinUrl: linkedinUrl.trim()
      });
      onClose();
    } catch (error) {
      console.error("Erro ao atualizar perfil:", error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div 
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <form 
        onClick={(e) => e.stopPropagation()} 
        onSubmit={handleUpdate} 
        className="bg-[#0b0e17] border border-white/10 p-6 rounded-2xl w-full max-w-md shadow-2xl overflow-y-auto max-h-[90vh] font-sans text-slate-200"
      >
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-white font-bold">Editar Perfil</h3>
          <button type="button" onClick={onClose}>
            <X className="h-5 w-5 text-slate-400 hover:text-white" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Nome */}
          <div>
            <label className="text-[10px] uppercase tracking-wider text-slate-400 block mb-1">Nome de Exibição</label>
            <input 
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-sm text-white focus:outline-none focus:border-purple-500 transition-colors"
            />
          </div>

          {/* GitHub Username */}
          <div>
            <label className="text-[10px] uppercase tracking-wider text-slate-400 block mb-1">Username do GitHub</label>
            <div className="relative flex items-center">
              <GitBranch size={14} className="absolute left-3 text-slate-500" />
              <input 
                type="text"
                placeholder="ex: seu-usuario"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500 transition-colors font-mono"
              />
            </div>
          </div>

          {/* LinkedIn Profile */}
          <div>
            <label className="text-[10px] uppercase tracking-wider text-slate-400 block mb-1">LinkedIn (Link ou Usuário)</label>
            <div className="relative flex items-center">
              <input 
                type="text"
                placeholder="ex: in/seu-perfil"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500 transition-colors font-mono"
              />
            </div>
          </div>
        </div>

        <button 
          type="submit"
          disabled={loading || !name.trim()}
          className="mt-6 w-full py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-bold text-sm transition-colors"
        >
          {loading ? 'Salvando...' : 'Salvar Alterações'}
        </button>
      </form>
    </div>,
    document.body
  );
}
