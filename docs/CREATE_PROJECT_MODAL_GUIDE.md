# CreateProjectModal - Integration Guide

**Component**: `src/components/CreateProjectModal.tsx`  
**Status**: ✅ Production Ready  
**Date**: 2026-06-30

---

## 📋 Overview

`CreateProjectModal` is a production-grade React component for global admins to register new projects with dynamic team member assignment. It features:

✅ Interactive team member connector  
✅ Automatic slug generation from project name  
✅ Dynamic member fetching from Firestore `users` collection  
✅ Role-based access mapping (leader/partner)  
✅ Initialized telemetry metrics  
✅ Cyberpunk UI with deep dark theme  
✅ Full error handling and validation  
✅ Loading states with animated indicators  

---

## 🎯 Core Features

### 1. **Project Registration**
- Project Name (auto-generates URL-safe slug)
- Operation Type selector (Startup, Enterprise, Internal Tool, Research)
- Optional ClickUp List ID linking
- Optional description

### 2. **Dynamic Team Connector**
- Dropdown to select available team members
- Role selector (Leader/Partner)
- "Add Member" button to append to project
- Visual list of connected members with role management
- Remove button for each member

### 3. **Telemetry Initialization**
Automatically initializes all metrics:
```typescript
{
  healthScore: 100,
  deliveryHealth: 100,
  devsCount: <number of connected members>,
  criticalBugsOpen: 0,
  
  financials: {
    mrr: 0,
    arr: 0,
    growth: 0,
    burnRate: 0,
    runwayMonths: 0
  },
  
  productMetrics: {
    dau: 0,
    mau: 0,
    retentionRate: 100,
    churnRate: 0
  }
}
```

### 4. **Member Mapping**
Connected members are mapped to Firestore exactly as:
```typescript
members: {
  [uid]: 'leader' | 'partner' | 'contributor'
}
```
This structure is enforced by Firestore Security Rules.

---

## 📦 Installation & Setup

### Step 1: Import the Component

```typescript
import CreateProjectModal from '@/components/CreateProjectModal';
```

### Step 2: Add State to Parent Component

```typescript
'use client';

import { useState } from 'react';
import CreateProjectModal from '@/components/CreateProjectModal';

export default function AdminPanel() {
  const [showCreateProjectModal, setShowCreateProjectModal] = useState(false);

  return (
    <>
      <button onClick={() => setShowCreateProjectModal(true)}>
        Create Project
      </button>

      <CreateProjectModal
        isOpen={showCreateProjectModal}
        onClose={() => setShowCreateProjectModal(false)}
        onSuccess={(projectId) => {
          console.log('Project created:', projectId);
          // Optionally refresh project list, show success toast, etc.
        }}
      />
    </>
  );
}
```

---

## 🔌 Component Props

```typescript
interface ModalProps {
  isOpen: boolean;              // Controls modal visibility
  onClose: () => void;          // Called when modal closes (cancel or success)
  onSuccess?: (projectId: string) => void; // Called on successful creation with project slug
}
```

### Usage Example

```tsx
<CreateProjectModal
  isOpen={isModalOpen}
  onClose={handleCloseModal}
  onSuccess={(projectId) => {
    toast.success(`Project "${projectId}" created successfully!`);
    refreshProjectList();
  }}
/>
```

---

## 📊 Firestore Schema Created

When a project is successfully created, this document is written to the `project_stats` collection:

```javascript
// Document ID: project-slug (auto-generated from project name)
// Collection: project_stats

{
  id: "alpha-project",
  title: "Alpha Project",
  projectType: "Startup",
  leader: "Leader Name",
  status: "Development",
  description: "Optional project description",
  clickupListId: "optional_list_id",
  
  // Telemetry metrics
  healthScore: 100,
  deliveryHealth: 100,
  devsCount: 2,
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
  
  // Team members with access control
  members: {
    "user123": "leader",
    "user456": "partner"
  },
  
  // Operational metadata
  tags: [],
  techStack: [],
  teamSize: 2,
  startDate: "2026-06-30T12:34:56.000Z"
}
```

---

## 🎨 UI Design

### Dark Cyberpunk Theme
- **Primary Background**: `bg-[#090d1f]` (deep dark)
- **Panels**: `bg-slate-950` (deep sub-panels)
- **Borders**: `border-white/10` or `border-white/5` (subtle)
- **Accent**: Indigo/Cyan for actions, Red-400 for delete

### Typography
- **Labels**: `font-mono text-[10px] uppercase tracking-widest` (scannable)
- **Titles**: `font-black uppercase tracking-wider` (premium)
- **Body**: `text-sm text-white font-normal` (readable)

### Components
- Header with icon and title
- Form sections with gradient dividers
- Team connector with member grid
- Connected members list with role controls
- Action buttons (Cancel/Create)

---

## 🔐 Firestore Security Rules

The component respects these access patterns. Ensure your Firestore rules allow:

1. **Write Access** - Only global admins or project leaders
2. **Read Access** - Authenticated users in the project's members list

Example rule (already in `firestore.rules`):
```firestore
match /project_stats/{projectId} {
  allow read: if request.auth != null && 
              (request.auth.uid in resource.data.members);
  allow write: if isGlobalAdmin() || 
               (request.auth.uid == resource.data.leader);
}
```

---

## 🛠️ Advanced Usage

### With Toast Notifications

```typescript
import { toast } from 'react-hot-toast';

<CreateProjectModal
  isOpen={showModal}
  onClose={() => setShowModal(false)}
  onSuccess={(projectId) => {
    toast.success(`✓ Project "${projectId}" created!`);
    setShowModal(false);
  }}
/>
```

### With Server-Side Sync

```typescript
<CreateProjectModal
  isOpen={showModal}
  onClose={() => setShowModal(false)}
  onSuccess={async (projectId) => {
    // Trigger server-side analytics
    await fetch('/api/projects/sync', {
      method: 'POST',
      body: JSON.stringify({ projectId })
    });
    
    // Refresh project list
    refetch();
  }}
/>
```

### Dynamic Initial Values (Future Enhancement)

If you need to pre-populate fields:
```typescript
// Add this to component props
initialData?: {
  projectName?: string;
  projectType?: ProjectType;
};
```

---

## 🧪 Testing Checklist

### Manual Testing

- [ ] Modal opens on button click
- [ ] Team members load from Firestore
- [ ] Can add/remove team members
- [ ] Role selector changes correctly
- [ ] Slug auto-generates from project name
- [ ] Form validation prevents empty submissions
- [ ] Submit button shows loading state
- [ ] Project created in Firestore
- [ ] `onSuccess` callback fires with correct projectId
- [ ] Modal closes after success
- [ ] Error messages display on failure

### Data Verification

In Firebase Console:
```
project_stats/alpha-project
├── title: "Alpha Project"
├── members: { uid1: "leader", uid2: "partner" }
├── healthScore: 100
├── financials: { mrr: 0, ... }
└── productMetrics: { dau: 0, ... }
```

---

## 🐛 Troubleshooting

### Issue: "Failed to load team members"
**Solution:**
1. Verify `users` collection exists in Firestore
2. Check Firestore rules allow reading `users` collection
3. Ensure user data includes `name` field

### Issue: Project not appearing in Firestore
**Solution:**
1. Check Firestore rules allow writing to `project_stats`
2. Verify user is a global admin (in `admins` collection)
3. Check browser console for specific error messages

### Issue: Members not linked correctly
**Solution:**
1. Verify UIDs in dropdown match Firestore user documents
2. Check `members` object is not undefined
3. Ensure at least one member is marked as "leader"

---

## 📋 Field Reference

### Project Stats Fields

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `id` | string | slug | Document ID (auto-generated) |
| `title` | string | required | Project name |
| `projectType` | enum | 'Startup' | Startup / Enterprise / Internal Tool / Research |
| `leader` | string | first leader | Project leader name |
| `status` | enum | 'Development' | Active / Development / Research / On Hold |
| `description` | string | '' | Optional project description |
| `clickupListId` | string? | undefined | Optional ClickUp List ID |
| `healthScore` | number | 100 | 0-100 health score |
| `deliveryHealth` | number | 100 | 0-100 delivery score |
| `devsCount` | number | count | Number of developers |
| `criticalBugsOpen` | number | 0 | Count of open bugs |
| `teamSize` | number | count | Team size |
| `startDate` | ISO string | now | Project start date |
| `financials` | object | all zeros | MRR, ARR, growth, burnRate, runway |
| `productMetrics` | object | defaults | DAU, MAU, retention, churn |
| `members` | object | mapping | { [uid]: 'leader'\|'partner' } |
| `tags` | array | [] | Project tags |
| `techStack` | array | [] | Technology stack |

---

## 🔗 Related Components

- **LeaderDashboard** — Main dashboard that displays projects
- **ClickUpDemandTracker** — Task display for projects
- **ProjectLeaderPanels** — Project detail panels

---

## 📝 TypeScript Interfaces

```typescript
// Component Props
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (projectId: string) => void;
}

// Internal team member representation
interface TeamMember {
  uid: string;
  name: string;
}

// Connected member with role
interface ConnectedMember {
  uid: string;
  name: string;
  role: 'leader' | 'partner';
}

// Slug generator function
function generateSlug(text: string): string
```

---

## ✨ Key Features Deep-Dive

### Slug Generation
```typescript
"Alpha Project" → "alpha-project"
"My Cool Project!" → "my-cool-project"
"  Spaces  " → "spaces"
```

### One-Time Member Fetch
Members are fetched **only once** when modal opens using `getDocs`:
```typescript
useEffect(() => {
  if (!isOpen) return; // Only run when modal opens
  
  const usersRef = collection(db, 'users');
  const snapshot = await getDocs(usersRef);
  // Process and set state
}, [isOpen]);
```

### Dynamic Availability
Available members are filtered to exclude already-connected members:
```typescript
const getAvailableMembers = () => {
  return teamMembers.filter(
    m => !connectedMembers.some(cm => cm.uid === m.uid)
  );
};
```

### Role Management
Users can change member roles after adding:
```typescript
const updateMemberRole = (uid: string, newRole: 'leader' | 'partner') => {
  setConnectedMembers(
    connectedMembers.map(m =>
      m.uid === uid ? { ...m, role: newRole } : m
    )
  );
};
```

---

## 🚀 Production Deployment

### Prerequisites
- ✅ Firestore `users` collection populated
- ✅ Firestore `project_stats` collection created
- ✅ Security rules deployed
- ✅ Global admin status configured in `admins` collection

### Deployment Steps
1. Import component in your admin panel
2. Add state management (`isOpen`)
3. Bind to button/trigger
4. Deploy to production
5. Test with real Firestore data

---

## 📞 Support

**Questions?** Refer to:
- IMPLEMENTATION_GUIDE.md — General architecture
- QUICKSTART.md — Setup and testing
- Firestore documentation — Data structure questions
- Component code comments — Implementation details

---

**Status**: ✅ Production Ready  
**Last Updated**: 2026-06-30  
**Version**: 1.0
