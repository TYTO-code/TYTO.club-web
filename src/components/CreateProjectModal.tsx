'use client';

import React, {
  useEffect,
  useState,
} from 'react';

import {
  FolderPlus,
  Users,
  Trash2,
  Save,
  X,
  Loader2,
  ChevronDown,
  UserPlus,
} from 'lucide-react';

import {
  createProject,
  type CreateProjectInput,
  type ProjectType,
} from '../services/projectService';

import {
  getPublicUsers,
} from '../services/userService';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (
    projectId: string
  ) => void;
}

interface TeamMember {
  uid: string;
  name: string;
}

type ConnectedMemberRole =
  | 'leader'
  | 'partner';

interface ConnectedMember {
  uid: string;
  name: string;
  role: ConnectedMemberRole;
}

export default function CreateProjectModal({
  isOpen,
  onClose,
  onSuccess,
}: ModalProps) {
  const [
    projectName,
    setProjectName,
  ] = useState('');

  const [
    projectType,
    setProjectType,
  ] = useState<ProjectType>(
    "Startup"
  );

  const [
    clickupListId,
    setClickupListId,
  ] = useState('');

  const [
    description,
    setDescription,
  ] = useState('');

  const [
    teamMembers,
    setTeamMembers,
  ] = useState<TeamMember[]>([]);

  const [
    selectedMemberId,
    setSelectedMemberId,
  ] = useState('');

  const [
    selectedRole,
    setSelectedRole,
  ] =
    useState<ConnectedMemberRole>(
      'leader'
    );

  const [
    connectedMembers,
    setConnectedMembers,
  ] = useState<
    ConnectedMember[]
  >([]);

  const [
    submitting,
    setSubmitting,
  ] = useState(false);

  const [
    loading,
    setLoading,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState<
    string | null
  >(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let cancelled = false;

    const fetchTeamMembers =
      async () => {
        setLoading(true);
        setError(null);

        try {
          const users =
            await getPublicUsers();

          if (cancelled) {
            return;
          }

          const members =
            users
              .filter(
                (user) =>
                  Boolean(
                    user.uid &&
                    user.name
                  )
              )
              .map((user) => ({
                uid: user.uid,
                name: user.name,
              }))
              .sort((a, b) =>
                a.name.localeCompare(
                  b.name
                )
              );

          setTeamMembers(
            members
          );
        } catch (err) {
          console.error(
            '[CreateProjectModal] Error fetching team members:',
            err
          );

          if (!cancelled) {
            setError(
              err instanceof Error
                ? err.message
                : 'Failed to load team members'
            );
          }
        } finally {
          if (!cancelled) {
            setLoading(false);
          }
        }
      };

    void fetchTeamMembers();

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const resetForm = () => {
    setProjectName('');
    setProjectType('Startup');
    setClickupListId('');
    setDescription('');
    setConnectedMembers([]);
    setSelectedMemberId('');
    setSelectedRole('leader');
    setError(null);
  };

  const handleClose = () => {
    if (submitting) {
      return;
    }

    resetForm();
    onClose();
  };

  const addMember = () => {
    if (!selectedMemberId) {
      setError(
        'Please select a team member'
      );
      return;
    }

    const alreadyConnected =
      connectedMembers.some(
        (member) =>
          member.uid ===
          selectedMemberId
      );

    if (alreadyConnected) {
      setError(
        'This member is already connected to the project'
      );
      return;
    }

    const selectedMember =
      teamMembers.find(
        (member) =>
          member.uid ===
          selectedMemberId
      );

    if (!selectedMember) {
      setError(
        'Selected member was not found'
      );
      return;
    }

    setConnectedMembers(
      (currentMembers) => {
        let role =
          selectedRole;

        const hasLeader =
          currentMembers.some(
            (member) =>
              member.role ===
              'leader'
          );

        // O primeiro membro será líder,
        // mesmo que "partner" esteja selecionado.
        if (
          currentMembers.length ===
          0 ||
          !hasLeader
        ) {
          role = 'leader';
        }

        // Mantém somente um líder.
        const normalizedMembers =
          role === 'leader'
            ? currentMembers.map(
              (member) => ({
                ...member,
                role:
                  'partner' as const,
              })
            )
            : currentMembers;

        return [
          ...normalizedMembers,
          {
            uid:
              selectedMember.uid,
            name:
              selectedMember.name,
            role,
          },
        ];
      }
    );

    setSelectedMemberId('');
    setSelectedRole('partner');
    setError(null);
  };

  const removeMember = (
    uid: string
  ) => {
    setConnectedMembers(
      (currentMembers) => {
        const removedMember =
          currentMembers.find(
            (member) =>
              member.uid === uid
          );

        const remainingMembers =
          currentMembers.filter(
            (member) =>
              member.uid !== uid
          );

        /*
         * Se o líder for removido,
         * transforma o primeiro membro
         * restante em líder.
         */
        if (
          removedMember?.role ===
          'leader' &&
          remainingMembers.length >
          0
        ) {
          return remainingMembers.map(
            (member, index) => ({
              ...member,
              role:
                index === 0
                  ? 'leader'
                  : 'partner',
            })
          );
        }

        return remainingMembers;
      }
    );
  };

  const updateMemberRole = (
    uid: string,
    newRole: ConnectedMemberRole
  ) => {
    setConnectedMembers(
      (currentMembers) => {
        if (
          newRole === 'leader'
        ) {
          return currentMembers.map(
            (member) => ({
              ...member,
              role:
                member.uid === uid
                  ? 'leader'
                  : 'partner',
            })
          );
        }

        const targetMember =
          currentMembers.find(
            (member) =>
              member.uid === uid
          );

        if (
          targetMember?.role ===
          'leader'
        ) {
          setError(
            'A project must have one leader'
          );

          return currentMembers;
        }

        return currentMembers.map(
          (member) =>
            member.uid === uid
              ? {
                ...member,
                role: newRole,
              }
              : member
        );
      }
    );
  };

  const handleSubmit = async (
    event: React.FormEvent<
      HTMLFormElement
    >
  ) => {
    event.preventDefault();
    setError(null);

    const normalizedName =
      projectName.trim();

    const normalizedDescription =
      description.trim();

    const normalizedClickupListId =
      clickupListId.trim();

    if (!normalizedName) {
      setError(
        'Project name is required'
      );
      return;
    }

    if (
      connectedMembers.length ===
      0
    ) {
      setError(
        'Please add at least one team member'
      );
      return;
    }

    const leader =
      connectedMembers.find(
        (member) =>
          member.role ===
          'leader'
      );

    if (!leader) {
      setError(
        'Please select a project leader'
      );
      return;
    }

    const members =
      connectedMembers.reduce<
        Record<
          string,
          ConnectedMemberRole
        >
      >(
        (
          membersObject,
          member
        ) => {
          membersObject[
            member.uid
          ] = member.role;

          return membersObject;
        },
        {}
      );

    const projectInput:
      CreateProjectInput = {
      title: normalizedName,
      projectType,
      description:
        normalizedDescription,
      leaderId: leader.uid,
      members,
    };

    if (
      normalizedClickupListId
    ) {
      projectInput.clickupListId =
        normalizedClickupListId;
    }

    setSubmitting(true);

    try {
      const createdProject =
        await createProject(
          projectInput
        );

      resetForm();

      onSuccess?.(
        createdProject.id
      );

      onClose();
    } catch (err) {
      console.error(
        '[CreateProjectModal] Error creating project:',
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : 'Failed to create project'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) {
    return null;
  }

  const availableMembers =
    teamMembers.filter(
      (member) =>
        !connectedMembers.some(
          (connectedMember) =>
            connectedMember.uid ===
            member.uid
        )
    );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      {/* Modal backdrop click to close */}
      <div className="absolute inset-0 -z-10" onClick={handleClose} />

      {/* Modal container */}
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#090d1f] border border-white/10 rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 p-6 border-b border-white/5 bg-[#090d1f]/95 backdrop-blur-sm flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-lg">
              <FolderPlus className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white uppercase tracking-wider">Create Project</h2>
              <p className="text-xs font-mono text-slate-400 uppercase tracking-widest mt-0.5">Register new operational unit</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            disabled={submitting}
            className="p-2 rounded-lg hover:bg-slate-950 transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Error message */}
          {error && (
            <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm font-mono">
              ⚠ {error}
            </div>
          )}

          {/* Basic Info Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="flex-1 h-[1px] bg-gradient-to-r from-slate-700 to-transparent" />
              <span className="text-xs font-mono text-slate-500 uppercase tracking-widest px-2">Project Details</span>
              <div className="flex-1 h-[1px] bg-gradient-to-l from-slate-700 to-transparent" />
            </div>

            {/* Project Name */}
            <div>
              <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-2">
                Project Name *
              </label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                disabled={submitting}
                placeholder="Enter project name..."
                className="w-full px-4 py-2.5 bg-slate-950 border border-white/10 rounded-lg text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-all disabled:opacity-50 font-mono text-sm"
              />

            </div>

            {/* Project Type */}
            <div>
              <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-2">
                Operation Type *
              </label>
              <div className="relative">
                <select
                  value={projectType}
                  onChange={(e) => setProjectType(e.target.value as any)}
                  disabled={submitting}
                  className="w-full px-4 py-2.5 bg-slate-950 border border-white/10 rounded-lg text-white focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-all disabled:opacity-50 font-mono text-sm appearance-none"
                >
                  <option value="Startup">Startup</option>
                  <option value="Enterprise">Enterprise Solution</option>
                  <option value="Internal Tool">Internal Tool</option>
                  <option value="Research">R&D Initiative</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
              </div>
            </div>

            {/* ClickUp List ID */}
            <div>
              <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-2">
                ClickUp List ID <span className="text-slate-600">(Optional)</span>
              </label>
              <input
                type="text"
                value={clickupListId}
                onChange={(e) => setClickupListId(e.target.value)}
                disabled={submitting}
                placeholder="e.g., abc123xyz..."
                className="w-full px-4 py-2.5 bg-slate-950 border border-white/10 rounded-lg text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-all disabled:opacity-50 font-mono text-sm"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-2">
                Description <span className="text-slate-600">(Optional)</span>
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={submitting}
                placeholder="Brief project overview..."
                rows={3}
                className="w-full px-4 py-2.5 bg-slate-950 border border-white/10 rounded-lg text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-all disabled:opacity-50 font-mono text-sm resize-none"
              />
            </div>
          </div>

          {/* Team Member Connector Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="flex-1 h-[1px] bg-gradient-to-r from-slate-700 to-transparent" />
              <span className="text-xs font-mono text-slate-500 uppercase tracking-widest px-2 flex items-center gap-1">
                <Users className="w-3 h-3" /> Team Connector
              </span>
              <div className="flex-1 h-[1px] bg-gradient-to-l from-slate-700 to-transparent" />
            </div>

            {/* Member Selector */}
            {loading ? (
              <div className="p-4 rounded-lg bg-slate-950 border border-white/5 flex items-center justify-center gap-2 text-slate-400 text-sm font-mono">
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading team members...
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-slate-950 border border-white/5 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* Member dropdown */}
                  <div className="relative">
                    <label className="block text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-1.5">
                      Select Member
                    </label>
                    <select
                      value={selectedMemberId}
                      onChange={(e) => setSelectedMemberId(e.target.value)}
                      disabled={submitting || availableMembers.length === 0}
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-all disabled:opacity-50 appearance-none font-mono"
                    >
                      <option value="">Choose member...</option>
                      {availableMembers.map((member) => (
                        <option key={member.uid} value={member.uid}>
                          {member.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-600 pointer-events-none" style={{ top: 'calc(50% + 8px)' }} />
                  </div>

                  {/* Role selector */}
                  <div className="relative">
                    <label className="block text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-1.5">
                      Access Tier
                    </label>
                    <select
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value as 'leader' | 'partner')}
                      disabled={submitting}
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-all disabled:opacity-50 appearance-none font-mono"
                    >
                      <option value="leader">Leader</option>
                      <option value="partner">Partner</option>
                    </select>
                    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-600 pointer-events-none" style={{ top: 'calc(50% + 8px)' }} />
                  </div>

                  {/* Add button */}
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={addMember}
                      disabled={submitting || !selectedMemberId}
                      className="w-full px-3 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 disabled:opacity-50 text-white rounded-lg font-mono text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2"
                    >
                      <UserPlus className="w-4 h-4" /> Add
                    </button>
                  </div>
                </div>

                {availableMembers.length === 0 && connectedMembers.length > 0 && (
                  <p className="text-[9px] font-mono text-slate-500">All available members connected</p>
                )}
              </div>
            )}

            {/* Connected Members List */}
            <div className="space-y-2">
              <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest">
                Connected Members ({connectedMembers.length})
              </label>
              {connectedMembers.length === 0 ? (
                <div className="p-4 rounded-lg bg-slate-950/50 border border-dashed border-white/10 text-slate-500 text-sm text-center font-mono">
                  No members connected yet
                </div>
              ) : (
                <div className="space-y-2">
                  {connectedMembers.map((member) => (
                    <div
                      key={member.uid}
                      className="p-3 rounded-lg bg-slate-950 border border-white/5 flex items-center justify-between hover:border-white/10 transition-all group"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center flex-shrink-0">
                          <span className="text-xs font-bold text-indigo-400">
                            {member.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-white truncate">{member.name}</p>
                          <p className="text-[9px] font-mono text-slate-500 truncate">{member.uid}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 ml-3">
                        <select
                          value={member.role}
                          onChange={(e) => updateMemberRole(member.uid, e.target.value as 'leader' | 'partner')}
                          disabled={submitting}
                          className="px-2.5 py-1 bg-black/40 border border-white/10 rounded text-white text-[10px] focus:outline-none focus:border-cyan-500/50 appearance-none disabled:opacity-50 font-mono font-bold"
                        >
                          <option value="leader">Leader</option>
                          <option value="partner">Partner</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => removeMember(member.uid)}
                          disabled={submitting}
                          className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 hover:border hover:border-red-500/20 transition-all disabled:opacity-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-6 border-t border-white/5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 rounded-lg border border-white/10 text-slate-300 hover:text-white hover:bg-slate-950 transition-all disabled:opacity-50 font-mono text-xs font-bold uppercase tracking-wider"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || connectedMembers.length === 0 || !projectName.trim()}
              className="px-4 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-700 disabled:opacity-50 text-white transition-all disabled:cursor-not-allowed font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Create Project
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
