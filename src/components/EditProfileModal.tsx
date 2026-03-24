'use client'

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { X } from 'lucide-react';

export default function EditProfileModal({ isOpen, onClose, userData, userId }: any) {
  const [name, setName] = useState(userData?.name || '');
  const [photoUrl, setPhotoUrl] = useState(userData?.photoUrl || '');
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (userData) {
      setName(userData.name || '');
      setPhotoUrl(userData.photoUrl || '');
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
        photoUrl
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
        className="bg-[#0b0e17] border border-white/10 p-6 rounded-2xl w-full max-w-md shadow-2xl overflow-y-auto max-h-[90vh]"
      >
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-white font-bold">Editar Perfil</h3>
          <button type="button" onClick={onClose}>
            <X className="h-5 w-5 text-slate-400 hover:text-white" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-[10px] uppercase text-slate-400 block mb-1">Nome de Exibição</label>
            <input 
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-sm text-white focus:outline-none focus:border-purple-500"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase text-slate-400 block mb-1">URL da Foto de Perfil</label>
            <input 
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-sm text-white focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>

        <button 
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
