# 🧩 Guia de Componentes

## Overview

Componentes React em `src/components/`. São blocos de UI reutilizáveis.

---

## Estrutura Geral de Componente

```typescript
import React from 'react';
import { SomeIcon } from 'lucide-react';

interface ComponentProps {
  title: string;
  onAction?: () => void;
  isLoading?: boolean;
}

/**
 * Descrição breve do que o componente faz.
 * 
 * @param title - Texto do título
 * @param onAction - Callback quando usuário clica
 * @param isLoading - Se está carregando
 * 
 * @example
 * <MyComponent title="Hello" onAction={() => console.log('clicou')} />
 */
export default function MyComponent({ 
  title, 
  onAction,
  isLoading = false 
}: ComponentProps) {
  
  return (
    <div className="flex items-center">
      <h2>{title}</h2>
      <button 
        onClick={onAction}
        disabled={isLoading}
      >
        {isLoading ? 'Carregando...' : 'Enviar'}
      </button>
    </div>
  );
}
```

---

## Componentes de Layout

### Navbars

**Arquivo:** `src/components/navbars.tsx`

Navegação horizontal (menu superior).

```typescript
interface NavbarsProps {
  user?: any;
}

<Navbars user={userData} />
```

**Inclui:**
- Links para páginas principais
- Ícone de usuário
- Logout

---

### BottomNav

**Arquivo:** `src/components/BottomNav.tsx`

Navegação mobile (rodapé).

```typescript
<BottomNav />
```

**Inclui:**
- Ícone home, missões, projetos, membros
- Ativo em mobile
- Fixo no rodapé

---

### Footer

**Arquivo:** `src/components/Footer.tsx`

Rodapé da aplicação.

```typescript
<Footer />
```

---

## Componentes de Dashboard

### EconomyPanel

**Arquivo:** `src/components/EconomyPanel.tsx`

Mostra saldo de Dracmas e transações recentes.

```typescript
interface EconomyPanelProps {
  userId: string;
  className?: string;
}

<EconomyPanel userId={user.uid} />
```

**Features:**
- Saldo atual
- Últimas 5 transações
- Botão para ver histórico completo
- Real-time updates

---

### AdminPanel

**Arquivo:** `src/components/AdminPanel.tsx`

Painel exclusivo para admins.

```typescript
interface AdminPanelProps {
  userId: string;
  isAdmin: boolean;
}

{isAdmin && <AdminPanel userId={userId} />}
```

**Features:**
- Gerenciar usuários
- Ver logs
- Editar constantes
- Reset de contas

---

### ActiveContracts

**Arquivo:** `src/components/ActiveContracts.tsx`

Lista de contratos em progresso.

```typescript
interface ActiveContractsProps {
  userId: string;
  limit?: number;
}

<ActiveContracts userId={user.uid} limit={5} />
```

**Mostra:**
- Missão
- Prazo
- Recompensa
- Botão para completar

---

### AchievementsList

**Arquivo:** `src/components/AchievementsList.tsx`

Lista de conquistas desbloqueadas.

```typescript
interface AchievementsListProps {
  userId: string;
  showLocked?: boolean;  // Mostrar não desbloqueadas?
}

<AchievementsList userId={user.uid} showLocked />
```

**Features:**
- Mostra ícone, nome, descrição
- Progresso para desbloqueadas
- Filtro locked/unlocked

---

## Componentes de Missões

### MissionBoard

**Arquivo:** `src/components/MissionBoard.tsx`

Board com todas as missões.

```typescript
interface MissionBoardProps {
  userId: string;
  filter?: {
    category?: MissionCategory;
    status?: string;
  };
}

<MissionBoard userId={user.uid} filter={{ category: 'Backend' }} />
```

**Features:**
- Lista de missões filtrável
- Card com título, descrição, recompensa
- Botão "Pegar Missão"
- Indicador de tier mínimo

---

### CreateMissionModal

**Arquivo:** `src/components/CreateMissionModal.tsx`

Modal para criar nova missão.

```typescript
interface CreateMissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  leaderProjects: { id: string; title: string }[];
  user: any;
}

const [isModalOpen, setIsModalOpen] = useState(false);

<CreateMissionModal
  isOpen={isModalOpen}
  onClose={() => setIsModalOpen(false)}
  leaderProjects={myProjects}
  user={userData}
/>
```

**Formulário:**
- Título da missão
- Categoria
- Descrição
- Público vs Privado (de projeto)
- Recompensa em Dracmas

**Validações:**
- Titulo não vazio
- Recompensa > 0
- Usuário tem Dracmas suficientes

---

## Componentes de Projetos

### CreateProjectModal

**Arquivo:** `src/components/CreateProjectModal.tsx`

Modal para criar novo projeto.

```typescript
interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
}

<CreateProjectModal
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  userId={user.uid}
/>
```

**Formulário:**
- Nome do projeto
- Descrição
- Budget inicial (Dracmas)

---

### ProjectDashboardTabs

**Arquivo:** `src/components/project-dashboard/ProjectDashboardTabs.tsx`

Abas do dashboard do projeto.

```typescript
interface ProjectDashboardTabsProps {
  projectId: string;
}

<ProjectDashboardTabs projectId="proj123" />
```

**Abas:**
- Overview (stats gerais)
- Missões
- Membros
- Orçamento
- Configurações

---

### ProjectDashboardHeader

**Arquivo:** `src/components/project-dashboard/ProjectDashboardHeader.tsx`

Cabeçalho com nome e ações.

```typescript
interface ProjectDashboardHeaderProps {
  projectId: string;
  canEdit: boolean;
}

<ProjectDashboardHeader projectId={id} canEdit={isLeader} />
```

---

### ProjectLeaderPanels

**Arquivo:** `src/components/ProjectLeaderPanels.tsx`

Painel para líderes de projeto.

```typescript
<ProjectLeaderPanels />
```

**Mostra:**
- Projetos que lidera
- Estatísticas
- Quick actions (criar missão, etc)

---

## Componentes de Usuário

### UserProfile

**Arquivo:** `src/components/UserProfile.tsx`

Perfil do usuário.

```typescript
interface UserProfileProps {
  userId: string;
  editable?: boolean;
}

<UserProfile userId="user123" editable={isOwner} />
```

**Mostra:**
- Avatar
- Email
- Tier com ícone
- XP e progresso até próximo tier
- Missões completadas
- Opção de editar (se dono)

---

### EditProfileModal

**Arquivo:** `src/components/EditProfileModal.tsx`

Modal para editar perfil.

```typescript
interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  onSave?: () => void;
}

<EditProfileModal
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  userId={user.uid}
  onSave={handleSave}
/>
```

**Campos editáveis:**
- Bio/Descrição
- Avatar
- Links sociais (opcional)

---

### NotificationsPanel

**Arquivo:** `src/components/NotificationsPanel.tsx`

Painel de notificações.

```typescript
interface NotificationsPanelProps {
  userId: string;
}

<NotificationsPanel userId={user.uid} />
```

**Features:**
- Badge com número de unread
- Lista de notificações
- Marcar como lido
- Deletar notificação

---

## Componentes de Transações

### TransactionHistory

**Arquivo:** `src/components/TransactionHistory.tsx`

Histórico de transações Dracmas.

```typescript
interface TransactionHistoryProps {
  userId: string;
  limit?: number;
  filterType?: TransactionType;
}

<TransactionHistory userId={user.uid} limit={20} />
```

**Mostra:**
- Data
- Tipo (mission_reward, transfer, etc)
- Descrição
- Valor (+ verde, - vermelho)
- Status

---

## UI Components (Radix/Tailwind)

**Localização:** `src/components/ui/`

Componentes base reutilizáveis.

### Badge

```typescript
import { Badge } from '../components/ui/badge';

<Badge variant="default">Aberta</Badge>
<Badge variant="secondary">Atribuída</Badge>
<Badge variant="outline">Completa</Badge>
```

---

### Card

```typescript
import { Card } from '../components/ui/card';

<Card>
  <h3>Título</h3>
  <p>Conteúdo</p>
</Card>
```

---

### Dialog

```typescript
import { Dialog, DialogContent, DialogTrigger } from '../components/ui/dialog';

<Dialog>
  <DialogTrigger>Abrir</DialogTrigger>
  <DialogContent>
    <h2>Modal</h2>
  </DialogContent>
</Dialog>
```

---

### Progress

```typescript
import { Progress } from '../components/ui/progress';

<Progress value={75} />  // 75%
```

---

## Padrões de Componentes

### ✅ Correto: Props bem tipadas

```typescript
interface MyComponentProps {
  title: string;
  count: number;
  onAction: () => void;
  isLoading?: boolean;
}

export default function MyComponent({
  title,
  count,
  onAction,
  isLoading = false
}: MyComponentProps) {
  // ...
}
```

### ✅ Correto: JSDoc

```typescript
/**
 * Mostra lista de missões do usuário.
 * 
 * @param userId - UID do usuário
 * @param filter - Filtros opcionais
 * 
 * @returns Componente renderizado
 * 
 * @example
 * <MissionList userId="user123" filter={{ category: 'Backend' }} />
 */
```

### ❌ Evitar: Props soltas

```typescript
// ❌ RUIM
function MyComponent(props: any) {
  return <div>{props.title}</div>;
}

// ✅ BOM
interface Props {
  title: string;
}

function MyComponent({ title }: Props) {
  return <div>{title}</div>;
}
```

### ✅ Correto: Usar hooks dentro de componentes

```typescript
function MyComponent({ userId }: { userId: string }) {
  const { balance, loading } = useEconomy(userId);
  
  if (loading) return <Skeleton />;
  
  return <div>Saldo: {balance}</div>;
}
```

---

## Checklist ao Criar Componente

- [ ] Nome descritivo (PascalCase)
- [ ] Props com interface tipada
- [ ] JSDoc comentário
- [ ] `export default` ao final
- [ ] Tailwind CSS para estilos
- [ ] Radix UI para dialogs/modals
- [ ] Lucide React para ícones
- [ ] Usar hooks personalizados
- [ ] Tratamento de loading/error
- [ ] Responsivo (mobile/desktop)

---

**Última atualização:** 2026-07-02
