// Example: AdminPanel Integration with CreateProjectModal

// src/components/AdminPanel.tsx
'use client';

import { useState } from 'react';
import { FolderPlus } from 'lucide-react';
import CreateProjectModal from '@/components/CreateProjectModal';

export default function AdminPanel() {
  const [isCreateProjectModalOpen, setIsCreateProjectModalOpen] = useState(false);

  const handleProjectCreated = (projectId: string) => {
    console.log(`✓ Project created: ${projectId}`);
    
    // Optional: Show success notification
    // toast.success(`Project "${projectId}" created successfully!`);
    
    // Optional: Refresh project list
    // refreshProjectList();
    
    // Optional: Redirect to project detail
    // navigate(`/projects/${projectId}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-wider text-white">
            Admin Panel
          </h1>
          <p className="text-sm text-white/60 font-mono">
            Project Management & Configuration
          </p>
        </div>
        
        {/* Create Project Button */}
        <button
          onClick={() => setIsCreateProjectModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs uppercase tracking-widest rounded border border-indigo-400/20 transition-colors"
        >
          <FolderPlus size={16} />
          New Project
        </button>
      </div>

      {/* Existing admin content */}
      <div className="grid gap-4">
        {/* ... other admin panels ... */}
      </div>

      {/* Create Project Modal */}
      <CreateProjectModal
        isOpen={isCreateProjectModalOpen}
        onClose={() => setIsCreateProjectModalOpen(false)}
        onSuccess={handleProjectCreated}
      />
    </div>
  );
}

// ============================================================================
// Alternative: LeaderDashboard Integration
// ============================================================================

// src/pages/LeaderDashboard.tsx (excerpt)
'use client';

import { useState } from 'react';
import CreateProjectModal from '@/components/CreateProjectModal';
import { FolderPlus } from 'lucide-react';

export default function LeaderDashboard() {
  const [showCreateProjectModal, setShowCreateProjectModal] = useState(false);
  const [projects, setProjects] = useState([]);

  const handleProjectCreated = (projectId: string) => {
    console.log(`✓ Created project: ${projectId}`);
    setShowCreateProjectModal(false);
    
    // Fetch updated projects list
    // refetchProjects();
  };

  return (
    <div className="min-h-screen bg-[#020617] p-6">
      {/* Header with Create Button */}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-black uppercase tracking-wider text-white">
          Projects Dashboard
        </h1>
        <button
          onClick={() => setShowCreateProjectModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs uppercase tracking-widest rounded-lg border border-indigo-400/30 hover:border-indigo-400/50 transition-all"
        >
          <FolderPlus size={16} />
          Create Project
        </button>
      </div>

      {/* Projects Grid */}
      <div className="grid gap-4">
        {/* ... project cards ... */}
      </div>

      {/* Create Project Modal */}
      <CreateProjectModal
        isOpen={showCreateProjectModal}
        onClose={() => setShowCreateProjectModal(false)}
        onSuccess={handleProjectCreated}
      />
    </div>
  );
}

// ============================================================================
// Advanced: With Toast Notifications
// ============================================================================

// Example with react-hot-toast
import { toast } from 'react-hot-toast';

<CreateProjectModal
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  onSuccess={(projectId) => {
    toast.success(
      (t) => (
        <div>
          <p className="font-bold">✓ Project Created</p>
          <p className="text-sm text-white/80">{projectId}</p>
        </div>
      ),
      {
        duration: 4000,
        icon: '🎉',
      }
    );
    
    // Refresh or redirect
    setTimeout(() => {
      window.location.href = `/projects/${projectId}`;
    }, 2000);
  }}
/>

// ============================================================================
// Advanced: With Loading State
// ============================================================================

const [isCreating, setIsCreating] = useState(false);

<button
  onClick={() => setIsCreating(true)}
  disabled={isCreating}
  className={`flex items-center gap-2 px-4 py-2 rounded transition-all ${
    isCreating
      ? 'bg-gray-600 cursor-not-allowed opacity-60'
      : 'bg-indigo-600 hover:bg-indigo-500'
  } text-white font-mono text-xs uppercase tracking-widest border border-indigo-400/30`}
>
  {isCreating ? (
    <>
      <Loader2 size={16} className="animate-spin" />
      Creating...
    </>
  ) : (
    <>
      <FolderPlus size={16} />
      New Project
    </>
  )}
</button>

<CreateProjectModal
  isOpen={isOpen}
  onClose={() => {
    setIsOpen(false);
    setIsCreating(false);
  }}
  onSuccess={(projectId) => {
    toast.success(`Project "${projectId}" created!`);
    setIsOpen(false);
    setIsCreating(false);
  }}
/>

// ============================================================================
// Advanced: With Validation & Error Handling
// ============================================================================

const [validationError, setValidationError] = useState<string | null>(null);

const handleCreateProject = (projectId: string) => {
  try {
    // Validate project was created in Firestore
    if (!projectId || projectId.length === 0) {
      setValidationError('Invalid project ID returned');
      return;
    }

    console.log(`✓ Project "${projectId}" created successfully`);
    
    // Clear errors
    setValidationError(null);
    
    // Close modal
    setIsOpen(false);
    
    // Show success
    toast.success(`Project "${projectId}" is now live!`);
    
  } catch (error) {
    setValidationError(`Failed to verify project: ${error.message}`);
    toast.error('Project creation failed');
  }
};

<CreateProjectModal
  isOpen={isOpen}
  onClose={() => {
    setIsOpen(false);
    setValidationError(null);
  }}
  onSuccess={handleCreateProject}
/>

{validationError && (
  <div className="mt-4 p-4 bg-red-900/20 border border-red-500/50 rounded text-red-400 font-mono text-xs">
    {validationError}
  </div>
)}

// ============================================================================
// File Structure After Integration
// ============================================================================
/*
src/
├── components/
│   ├── CreateProjectModal.tsx        ← The modal component
│   ├── AdminPanel.tsx                ← Updated with modal
│   └── ...
├── pages/
│   ├── LeaderDashboard.tsx          ← Updated with modal
│   ├── AdminPanel.tsx                ← Optional alternative
│   └── ...
└── ...

firestore.rules                        ← Deploy this to Firebase Console
CREATE_PROJECT_MODAL_GUIDE.md          ← This documentation
*/
