'use client';

import React, { useEffect, useState } from 'react';
import {
  FolderPlus,
  Users,
  Trash2,
  Save,
  X,
  Loader2,
  ChevronDown,
  UserPlus
} from 'lucide-react';
import { db } from '../services/firebase';
import {
  collection,
  getDocs,
  setDoc,
  doc
} from 'firebase/firestore';
import { ProjectStats } from '../config/projectCodex';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (projectId: string) => void;
}

interface TeamMember {
  uid: string;
  name: string;
}

interface ConnectedMember {
  uid: string;
  name: string;
  role: 'leader' | 'partner';
}

const generateSlug = (text: string): string => {
  return text
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
};

export default function CreateProjectModal({ isOpen, onClose, onSuccess }: ModalProps) {
  // Form state
  const [projectName, setProjectName] = useState('');
  const [projectType, setProjectType] = useState<'Startup' | 'Enterprise' | 'Internal Tool' | 'Research'>('Startup');
  const [clickupWorkspaceId, setClickupWorkspaceId] = useState('');
  const [description, setDescription] = useState('');

  // Team member management
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [selectedRole, setSelectedRole] = useState<'leader' | 'partner'>('leader');
  const [connectedMembers, setConnectedMembers] = useState<ConnectedMember[]>([]);

  // UI state
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch team members when modal opens
  useEffect(() => {
    if (!isOpen) return;

    const fetchTeamMembers = async () => {
      setLoading(true);
      setError(null);
      try {
        const usersRef = collection(db, 'users');
        const snapshot = await getDocs(usersRef);
        const members = snapshot.docs.map((doc) => ({
          uid: doc.id,
          name: doc.data().name || 'Unknown'
        }));
        setTeamMembers(members);
      } catch (err) {
        console.error('[CreateProjectModal] Error fetching team members:', err);
        setError('Failed to load team members');
      } finally {
        setLoading(false);
      }
    };

    fetchTeamMembers();
  }, [isOpen]);

  // Add member to connected list
  const addMember = () => {
    if (!selectedMemberId) {
      setError('Please select a team member');
      return;
    }

    // Check if already connected
    if (connectedMembers.some((m) => m.uid === selectedMemberId)) {
      setError('This member is already connected to the project');
      return;
    }

    const member = teamMembers.find((m) => m.uid === selectedMemberId);
    if (member) {
      setConnectedMembers([
        ...connectedMembers,
        {
          uid: member.uid,
          name: member.name,
          role: selectedRole
        }
      ]);
      setSelectedMemberId('');
      setError(null);
    }
  };

  // Remove member from connected list
  const removeMember = (uid: string) => {
    setConnectedMembers(connectedMembers.filter((m) => m.uid !== uid));
  };

  // Update member role
  const updateMemberRole = (uid: string, newRole: 'leader' | 'partner') => {
    setConnectedMembers(
      connectedMembers.map((m) => (m.uid === uid ? { ...m, role: newRole } : m))
    );
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!projectName.trim()) {
      setError('Project name is required');
      return;
    }

    if (connectedMembers.length === 0) {
      setError('Please add at least one team member');
      return;
    }

    setSubmitting(true);

    try {
      const slug = generateSlug(projectName);

      // Build members object from connected members
      const membersObject: { [uid: string]: 'leader' | 'partner' } = {};
      connectedMembers.forEach((member) => {
        membersObject[member.uid] = member.role;
      });

      // Initialize telemetry data
      const projectData: ProjectStats = {
        id: slug,
        title: projectName,
        projectType,
        leader: connectedMembers.find((m) => m.role === 'leader')?.name || connectedMembers[0].name,
        status: 'Development',
        description,
        members: membersObject,

        // Telemetry metrics - initialized with defaults
        healthScore: 100,
        deliveryHealth: 100,
        devsCount: connectedMembers.length,
        criticalBugsOpen: 0,
        
        // Financial metrics
        financials: {
          mrr: 0,
          arr: 0,
          growth: 0,
          burnRate: 0,
          runwayMonths: 0
        },
        
        // Product metrics
        productMetrics: {
          dau: 0,
          mau: 0,
          retentionRate: 100,
          churnRate: 0
        },

        // Operational metadata
        tags: [],
        techStack: [],
        startDate: new Date().toISOString(),
        teamSize: connectedMembers.length
      };

      if (clickupWorkspaceId.trim()) {
        projectData.clickupWorkspaceId = clickupWorkspaceId.trim();
      }

      // Write to Firestore
      const projectRef = doc(db, 'project_stats', slug);
      await setDoc(projectRef, projectData);

      // Reset form
      setProjectName('');
      setProjectType('Startup');
      setClickupWorkspaceId('');
      setDescription('');
      setConnectedMembers([]);
      setSelectedMemberId('');

      // Call success callback
      if (onSuccess) {
        onSuccess(slug);
      }

      // Close modal
      onClose();
    } catch (err) {
      console.error('[CreateProjectModal] Error creating project:', err);
      setError(err instanceof Error ? err.message : 'Failed to create project');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const getAvailableMembers = () => {
    return teamMembers.filter((m) => !connectedMembers.some((cm) => cm.uid === m.uid));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      {/* Modal backdrop click to close */}
      <div className="absolute inset-0 -z-10" onClick={onClose} />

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
            onClick={onClose}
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
              {projectName && (
                <p className="text-[9px] font-mono text-slate-500 mt-1.5">
                  → Slug: <span className="text-cyan-400">{generateSlug(projectName)}</span>
                </p>
              )}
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

            {/* ClickUp Workspace ID */}
            <div>
              <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-2">
                ClickUp Workspace ID <span className="text-slate-600">(Optional)</span>
              </label>
              <input
                type="text"
                value={clickupWorkspaceId}
                onChange={(e) => setClickupWorkspaceId(e.target.value)}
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
                      disabled={submitting || getAvailableMembers().length === 0}
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-all disabled:opacity-50 appearance-none font-mono"
                    >
                      <option value="">Choose member...</option>
                      {getAvailableMembers().map((member) => (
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

                {getAvailableMembers().length === 0 && connectedMembers.length > 0 && (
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
