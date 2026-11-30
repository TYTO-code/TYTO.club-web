'use client'

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { doc, updateDoc } from 'firebase/firestore';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updateEmail,
  updatePassword,
} from 'firebase/auth';
import { auth, db } from '../services/firebase';
import { X, GitBranch, Camera, Link2, Upload, Activity, Globe, Code2, Plus, Kanban, Mail, KeyRound, ShieldCheck, Lock, MessageCircle, Phone, Sparkles } from 'lucide-react'; // Importado o Globe
import { useAlertModal } from './AlertModalProvider';
import { normalizarWhatsapp } from '../utils/whatsapp';
import AvatarEditorModal from './avatar/AvatarEditorModal';
import MemberAvatar from './avatar/MemberAvatar';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

function getAuthErrorMessage(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const code = String((err as { code: string }).code);

    switch (code) {
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'Senha atual incorreta.';
      case 'auth/requires-recent-login':
        return 'Por segurança, saia e faça login novamente antes de alterar isso.';
      case 'auth/email-already-in-use':
        return 'Este e-mail já está em uso por outra conta.';
      case 'auth/invalid-email':
        return 'Informe um endereço de e-mail válido.';
      case 'auth/weak-password':
        return 'A nova senha deve ter pelo menos 6 caracteres.';
      case 'auth/too-many-requests':
        return 'Muitas tentativas. Tente novamente mais tarde.';
    }
  }

  return err instanceof Error ? err.message : 'Não foi possível concluir a operação.';
}

export default function EditProfileModal({ isOpen, onClose, userData, userId }: any) {
  const { showAlert } = useAlertModal();
  const [name, setName] = useState(userData?.name || '');
  const [photoUrl, setPhotoUrl] = useState(userData?.photoUrl || '');
  const [githubUrl, setGithubUrl] = useState(userData?.githubUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState(userData?.linkedinUrl || '');
  const [status, setStatus] = useState(userData?.status || 'Available');
  const [websiteUrl, setWebsiteUrl] = useState(userData?.websiteUrl || ''); // Novo Estado para o Website
  const [clickupEmail, setClickupEmail] = useState(userData?.clickupEmail || '');
  const [discordId, setDiscordId] = useState(userData?.discordId || '');
  const [whatsapp, setWhatsapp] = useState(userData?.whatsapp || '');
  const [techStack, setTechStack] = useState<string[]>(userData?.techStack || []);
  const [techInput, setTechInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isAvatarEditorOpen, setIsAvatarEditorOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);

  const clickupEmailError =
    clickupEmail.trim().length > 0 && !isValidEmail(clickupEmail) ? 'Informe um e-mail válido.' : '';

  // Estados da seção "Segurança da Conta" (troca de e-mail de login e senha)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newLoginEmail, setNewLoginEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [updatingEmail, setUpdatingEmail] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAddTech = () => {
    const trimmed = techInput.trim();
    if (!trimmed) return;
    if (techStack.some((tech) => tech.toLowerCase() === trimmed.toLowerCase())) {
      setTechInput('');
      return;
    }
    setTechStack((prev) => [...prev, trimmed]);
    setTechInput('');
  };

  const handleRemoveTech = (index: number) => {
    setTechStack((prev) => prev.filter((_, i) => i !== index));
  };

  // Trava o scroll da página principal ao abrir o modal
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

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
      setStatus(userData.status || 'Available');
      setWebsiteUrl(userData.websiteUrl || ''); // Sincroniza o website vindo do banco
      setClickupEmail(userData.clickupEmail || '');
      setDiscordId(userData.discordId || '');
      setWhatsapp(userData.whatsapp || '');
      setTechStack(userData.techStack || []);
    }
  }, [userData]);

  // Conversão de arquivo local para Base64
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showAlert("A imagem deve ter no máximo 2MB.", { type: "warning" });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    if (clickupEmailError) {
      showAlert(clickupEmailError, { type: 'warning' });
      return;
    }

    const whatsappNormalizado = normalizarWhatsapp(whatsapp);
    if (whatsappNormalizado === null) {
      showAlert('WhatsApp inválido. Use o formato internacional, ex: +55 11 99999-8888.', { type: 'warning' });
      return;
    }

    setLoading(true);
    try {
      const userRef = doc(db, 'users', userId);

      // Atualiza no documento principal do usuário incluindo o website
      await updateDoc(userRef, {
        name,
        photoUrl: photoUrl.trim(),
        githubUrl: githubUrl.trim(),
        linkedinUrl: linkedinUrl.trim(),
        status: status,
        websiteUrl: websiteUrl.trim(), // Salvando o website no Firestore
        clickupEmail: clickupEmail.trim().toLowerCase(),
        discordId: discordId.trim(),
        whatsapp: whatsappNormalizado,
        techStack
      });

      // Se duplicar esses dados na public_users, atualiza aqui também:
      const publicUserRef = doc(db, 'public_users', userId);
      await updateDoc(publicUserRef, {
        name,
        photoUrl: photoUrl.trim(),
        status: status,
        websiteUrl: websiteUrl.trim(), // Mantendo sincronizado no perfil público
        techStack
      }).catch(() => {
        // Ignora caso o documento público não exista
      });

      onClose();
    } catch (error) {
      console.error("Erro ao atualizar perfil:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateLoginEmail = async () => {
    const currentUser = auth.currentUser;
    const trimmedEmail = newLoginEmail.trim();

    if (!currentUser || !currentUser.email) return;

    if (!isValidEmail(trimmedEmail)) {
      showAlert('Informe um e-mail válido.', { type: 'warning' });
      return;
    }
    if (!currentPassword) {
      showAlert('Informe sua senha atual para confirmar a alteração.', { type: 'warning' });
      return;
    }

    setUpdatingEmail(true);
    try {
      const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
      await reauthenticateWithCredential(currentUser, credential);
      await updateEmail(currentUser, trimmedEmail);

      if (userId) {
        await updateDoc(doc(db, 'users', userId), { email: trimmedEmail });
      }

      setNewLoginEmail('');
      setCurrentPassword('');
      showAlert('E-mail de login atualizado com sucesso.', { type: 'success' });
    } catch (error) {
      console.error('Erro ao atualizar e-mail de login:', error);
      showAlert(getAuthErrorMessage(error), { type: 'error' });
    } finally {
      setUpdatingEmail(false);
    }
  };

  const handleUpdateLoginPassword = async () => {
    const currentUser = auth.currentUser;

    if (!currentUser || !currentUser.email) return;

    if (newPassword.length < 6) {
      showAlert('A nova senha deve ter pelo menos 6 caracteres.', { type: 'warning' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      showAlert('As senhas não coincidem.', { type: 'warning' });
      return;
    }
    if (!currentPassword) {
      showAlert('Informe sua senha atual para confirmar a alteração.', { type: 'warning' });
      return;
    }

    setUpdatingPassword(true);
    try {
      const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
      await reauthenticateWithCredential(currentUser, credential);
      await updatePassword(currentUser, newPassword);

      setNewPassword('');
      setConfirmNewPassword('');
      setCurrentPassword('');
      showAlert('Senha atualizada com sucesso.', { type: 'success' });
    } catch (error) {
      console.error('Erro ao atualizar senha:', error);
      showAlert(getAuthErrorMessage(error), { type: 'error' });
    } finally {
      setUpdatingPassword(false);
    }
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div 
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <form 
        onClick={(e) => e.stopPropagation()} 
        onSubmit={handleUpdate} 
        className="p-6 w-full max-w-md overflow-y-auto max-h-[90vh] font-sans text-slate-200 relative group cmd-card"
      >
        {/* Glow de fundo sutil */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-purple-600/10 rounded-full blur-3xl pointer-events-none -z-10" />

        <div className="flex justify-between items-center mb-6">
          <h3 className="text-white font-bold tracking-tight text-lg">Editar Perfil</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-white/5 transition-colors">
            <X className="h-5 w-5 text-slate-400 hover:text-white" />
          </button>
        </div>

        {/* Gerenciamento da Foto de Perfil */}
        <div className="flex flex-col items-center mb-6 section-avatar">
          <div className="relative w-24 h-24 mb-3 group/avatar">
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-purple-600 to-cyan-500 opacity-40 blur animate-pulse" />
            <div className="relative w-full h-full rounded-full border-2 border-purple-500/40 bg-slate-900 overflow-hidden flex items-center justify-center">
              <MemberAvatar
                uid={userId}
                name={name}
                photoUrl={photoUrl}
                className="w-full h-full rounded-full text-2xl"
              />
              
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute inset-0 bg-black/60 opacity-0 group-hover/avatar:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 text-[10px] uppercase tracking-wider font-bold text-white cursor-pointer"
              >
                <Camera size={16} className="text-purple-400" />
                Alterar
              </button>
            </div>
          </div>

          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/*" 
            className="hidden" 
          />

          <div className="flex gap-4 text-xs">
            <button 
              type="button" 
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 text-slate-400 hover:text-purple-400 transition-colors"
            >
              <Upload size={12} /> Upload arquivo
            </button>
            <span className="text-slate-600">|</span>
            <button 
              type="button" 
              onClick={() => setShowUrlInput(!showUrlInput)}
              className={`flex items-center gap-1.5 transition-colors ${showUrlInput ? 'text-cyan-500' : 'text-slate-400 hover:text-cyan-500'}`}
            >
              <Link2 size={12} /> Inserir URL
            </button>
            <span className="text-slate-600">|</span>
            <button
              type="button"
              onClick={() => setIsAvatarEditorOpen(true)}
              className="flex items-center gap-1.5 text-slate-400 hover:text-cyan-400 transition-colors"
            >
              <Sparkles size={12} /> Montar avatar
            </button>
          </div>
          <p className="mt-2 text-[10px] text-slate-500 text-center">Com avatar montado, ele aparece no lugar da foto.</p>
          {isAvatarEditorOpen && <AvatarEditorModal onClose={() => setIsAvatarEditorOpen(false)} name={name} />}

          {showUrlInput && (
            <div className="w-full mt-3 animate-fadeIn">
              <input 
                type="url"
                placeholder="https://exemplo.com/sua-foto.png"
                value={photoUrl.startsWith('data:image') ? '' : photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                className="w-full bg-black/40 border border-white/5 focus:border-cyan-500/50 rounded-lg p-2 text-xs text-slate-300 focus:outline-none transition-colors font-mono"
              />
            </div>
          )}
        </div>

        <div className="space-y-4">
          {/* Nome */}
          <div data-tutorial="profile-name">
            <label className="text-[10px] uppercase tracking-widest font-bold text-slate-400 block mb-1 ml-0.5">Nome de Exibição</label>
            <input 
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg p-2.5 text-sm text-white focus:outline-none transition-colors"
            />
          </div>

          {/* Status de Disponibilidade */}
          <div>
            <label className="text-[10px] uppercase tracking-widest font-bold text-slate-400 block mb-1 ml-0.5">Status de Disponibilidade</label>
            <div className="relative flex items-center">
              <Activity size={16} className="absolute left-3 text-slate-500 pointer-events-none" />
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg pl-10 pr-3 py-2.5 text-sm text-white focus:outline-none transition-colors appearance-none cursor-pointer"
              >
                <option value="Available" className="bg-tyto-panel text-emerald-400">Available (Disponível)</option>
                <option value="On Mission" className="bg-tyto-panel text-orange-400">On Mission (Em Missão)</option>
                <option value="Leading" className="bg-tyto-panel text-purple-400">Leading (Liderando Projeto)</option>
                <option value="Training" className="bg-tyto-panel text-amber-400">Training (Em Treinamento)</option>
                <option value="Bench" className="bg-tyto-panel text-blue-400">Bench (Na Reserva / Aguardando)</option>
                <option value="Resting" className="bg-tyto-panel text-pink-400">Resting (Descansando / AFK)</option>
                <option value="Studying" className="bg-tyto-panel text-cyan-400">Studying (Estudando / Focado)</option>
              </select>
              <div className="absolute right-3 pointer-events-none text-slate-500 text-xs">▼</div>
            </div>
          </div>

          {/* NOVO: Website Pessoal */}
          <div>
            <label className="text-[10px] uppercase tracking-widest font-bold text-slate-400 block mb-1 ml-0.5">Website Pessoal</label>
            <div className="relative flex items-center">
              <Globe size={16} className="absolute left-3 text-slate-500 pointer-events-none" />
              <input 
                type="url"
                placeholder="https://seu-site.com"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                className="w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg pl-10 pr-3 py-2.5 text-sm text-white focus:outline-none transition-colors font-mono"
              />
            </div>
          </div>

          {/* Email do ClickUp */}
          <div>
            <label className="text-[10px] uppercase tracking-widest font-bold text-slate-400 block mb-1 ml-0.5">E-mail do ClickUp</label>
            <div className="relative flex items-center">
              <Kanban size={16} className="absolute left-3 text-slate-500 pointer-events-none" />
              <input
                type="email"
                placeholder="seu-email@exemplo.com"
                value={clickupEmail}
                onChange={(e) => setClickupEmail(e.target.value)}
                className={`w-full bg-black/40 border rounded-lg pl-10 pr-3 py-2.5 text-sm text-white focus:outline-none transition-colors font-mono ${
                  clickupEmailError ? 'border-rose-500/60 focus:border-rose-500' : 'border-white/5 focus:border-purple-500/50'
                }`}
              />
            </div>
            {clickupEmailError && (
              <p className="mt-1 text-[10px] text-rose-400 ml-0.5">{clickupEmailError}</p>
            )}
            <p className="mt-1 text-[10px] text-slate-500 ml-0.5">Usado para identificar suas demandas no ClickUp.</p>
          </div>

          {/* Discord ID */}
          <div>
            <label className="text-[10px] uppercase tracking-widest font-bold text-slate-400 block mb-1 ml-0.5">ID do Discord</label>
            <div className="relative flex items-center">
              <MessageCircle size={16} className="absolute left-3 text-slate-500 pointer-events-none" />
              <input
                type="text"
                placeholder="ex: 123456789012345678"
                value={discordId}
                onChange={(e) => setDiscordId(e.target.value)}
                className="w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg pl-10 pr-3 py-2.5 text-sm text-white focus:outline-none transition-colors font-mono"
              />
            </div>
            <p className="mt-1 text-[10px] text-slate-500 ml-0.5">Usado para vincular sua conta ao servidor do Discord.</p>
          </div>

          {/* WhatsApp */}
          <div>
            <label className="text-[10px] uppercase tracking-widest font-bold text-slate-400 block mb-1 ml-0.5">WhatsApp</label>
            <div className="relative flex items-center">
              <Phone size={16} className="absolute left-3 text-slate-500 pointer-events-none" />
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="ex: +55 11 99999-8888"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg pl-10 pr-3 py-2.5 text-sm text-white focus:outline-none transition-colors font-mono"
              />
            </div>
            <p className="mt-1 text-[10px] text-slate-500 ml-0.5">Opcional. Com DDI (ex: +55). Será usado para conectar sua conta ao bot no WhatsApp.</p>
          </div>

          {/* GitHub Username */}
          <div>
            <label className="text-[10px] uppercase tracking-widest font-bold text-slate-400 block mb-1 ml-0.5">Username do GitHub</label>
            <div className="relative flex items-center">
              <GitBranch size={16} className="absolute left-3 text-slate-500" />
              <input 
                type="text"
                placeholder="ex: seu-usuario"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg pl-10 pr-3 py-2.5 text-sm text-white focus:outline-none transition-colors font-mono"
              />
            </div>
          </div>

          {/* LinkedIn Profile */}
          <div>
            <label className="text-[10px] uppercase tracking-widest font-bold text-slate-400 block mb-1 ml-0.5">LinkedIn (Link ou Usuário)</label>
            <div className="relative flex items-center">
              <input
                type="text"
                placeholder="ex: in/seu-perfil"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                className="w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg pl-10 pr-3 py-2.5 text-sm text-white focus:outline-none transition-colors font-mono"
              />
            </div>
          </div>

          {/* Tech Stack */}
          <div data-tutorial="profile-stack">
            <label className="text-[10px] uppercase tracking-widest font-bold text-slate-400 block mb-1 ml-0.5">Tech Stack</label>
            <div className="relative flex items-center gap-2">
              <div className="relative flex-1">
                <Code2 size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                <input
                  type="text"
                  placeholder="ex: React, Node.js, Python..."
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTech();
                    }
                  }}
                  className="w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg pl-10 pr-3 py-2.5 text-sm text-white focus:outline-none transition-colors font-mono"
                />
              </div>
              <button
                type="button"
                onClick={handleAddTech}
                disabled={!techInput.trim()}
                className="shrink-0 p-2.5 rounded-lg bg-purple-500/10 border border-purple-500/30 text-purple-300 hover:bg-purple-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                aria-label="Adicionar tecnologia"
              >
                <Plus size={16} />
              </button>
            </div>

            {techStack.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {techStack.map((tech, idx) => (
                  <span
                    key={`${tech}-${idx}`}
                    className="flex items-center gap-1.5 text-[10px] font-mono text-slate-300 bg-slate-800/60 pl-2 pr-1.5 py-1 rounded border border-white/10"
                  >
                    {tech}
                    <button
                      type="button"
                      onClick={() => handleRemoveTech(idx)}
                      className="text-slate-500 hover:text-rose-400 transition-colors"
                      aria-label={`Remover ${tech}`}
                    >
                      <X size={11} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <button
          type="submit"
          data-tutorial="profile-save"
          disabled={loading || !name.trim()}
          className="mt-6 w-full py-3 bg-gradient-to-r from-purple-600 to-cyan-500 hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-black uppercase tracking-widest text-xs shadow-[0_0_15px_rgba(147,51,234,0.3)] transition-all duration-300"
        >
          {loading ? 'Salvando Sincronização...' : 'Salvar Alterações'}
        </button>

        {/* Segurança da Conta: troca de e-mail de login e senha */}
        <div className="mt-6 pt-5 border-t border-white/10 space-y-4">
          <h4 className="flex items-center gap-1.5 text-[11px] uppercase tracking-widest font-bold text-slate-300">
            <ShieldCheck size={13} className="text-purple-400" /> Segurança da Conta
          </h4>

          <div>
            <label className="text-[10px] uppercase tracking-widest font-bold text-slate-400 block mb-1 ml-0.5">Senha Atual</label>
            <div className="relative flex items-center">
              <KeyRound size={16} className="absolute left-3 text-slate-500 pointer-events-none" />
              <input
                type="password"
                autoComplete="current-password"
                placeholder="Necessária para confirmar as alterações abaixo"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg pl-10 pr-3 py-2.5 text-sm text-white focus:outline-none transition-colors font-mono"
              />
            </div>
          </div>

          <div className="rounded-lg border border-white/5 p-3 space-y-2">
            <label className="text-[10px] uppercase tracking-widest font-bold text-slate-400 block ml-0.5">Novo E-mail de Login</label>
            <div className="relative flex items-center">
              <Mail size={16} className="absolute left-3 text-slate-500 pointer-events-none" />
              <input
                type="email"
                autoComplete="email"
                placeholder="novo-email@exemplo.com"
                value={newLoginEmail}
                onChange={(e) => setNewLoginEmail(e.target.value)}
                className="w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg pl-10 pr-3 py-2.5 text-sm text-white focus:outline-none transition-colors font-mono"
              />
            </div>
            <button
              type="button"
              onClick={handleUpdateLoginEmail}
              disabled={updatingEmail || !newLoginEmail.trim() || !currentPassword}
              className="w-full py-2 bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 rounded-lg font-bold uppercase tracking-widest text-[10px] transition-colors"
            >
              {updatingEmail ? 'Atualizando...' : 'Atualizar E-mail'}
            </button>
          </div>

          <div className="rounded-lg border border-white/5 p-3 space-y-2">
            <label className="text-[10px] uppercase tracking-widest font-bold text-slate-400 block ml-0.5">Nova Senha</label>
            <div className="relative flex items-center">
              <Lock size={16} className="absolute left-3 text-slate-500 pointer-events-none" />
              <input
                type="password"
                autoComplete="new-password"
                placeholder="Mínimo de 6 caracteres"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg pl-10 pr-3 py-2.5 text-sm text-white focus:outline-none transition-colors font-mono"
              />
            </div>
            <div className="relative flex items-center">
              <Lock size={16} className="absolute left-3 text-slate-500 pointer-events-none" />
              <input
                type="password"
                autoComplete="new-password"
                placeholder="Confirme a nova senha"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg pl-10 pr-3 py-2.5 text-sm text-white focus:outline-none transition-colors font-mono"
              />
            </div>
            <button
              type="button"
              onClick={handleUpdateLoginPassword}
              disabled={updatingPassword || !newPassword || !confirmNewPassword || !currentPassword}
              className="w-full py-2 bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 rounded-lg font-bold uppercase tracking-widest text-[10px] transition-colors"
            >
              {updatingPassword ? 'Atualizando...' : 'Atualizar Senha'}
            </button>
          </div>
        </div>
      </form>
    </div>,
    document.body
  );
}