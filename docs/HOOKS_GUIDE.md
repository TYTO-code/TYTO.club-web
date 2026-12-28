# 🪝 Guia de Hooks Personalizados

## Overview

Custom hooks em React permitem compartilhar estado e lógica entre componentes. Todos estão em `src/hooks/`.

---

## useEconomy

**Arquivo:** `src/hooks/useEconomy.ts`

Obtém o saldo de Dracmas do usuário em tempo real.

### Assinatura

```typescript
function useEconomy(userId: string): {
  balance: number;    // Saldo atual em Dracmas
  loading: boolean;   // Carregando?
}
```

### Uso

```typescript
import { useEconomy } from '../hooks/useEconomy';

function WalletComponent({ userId }: { userId: string }) {
  const { balance, loading } = useEconomy(userId);
  
  if (loading) return <div>Carregando saldo...</div>;
  
  return <div>Saldo: {balance} Dracmas</div>;
}
```

### Como funciona

1. `useEffect` dispara quando `userId` muda
2. Usa `onSnapshot()` do Firestore para observar documento `/users/{userId}`
3. Atualiza `balance` em tempo real
4. Cleanup automático com `unsubscribe`

### Casos de uso

- Mostrar saldo no header
- Validar se usuário tem Dracmas suficientes antes de ação
- Atualizar wallet após compra

---

## useMissions

**Arquivo:** `src/hooks/useMissions.ts`

Carrega missões disponíveis ou do usuário.

### Assinatura

```typescript
function useMissions(userId: string, filter?: {
  category?: MissionCategory;
  status?: 'open' | 'assigned' | 'completed';
}): {
  missions: Mission[];
  loading: boolean;
  error?: Error;
}
```

### Uso

```typescript
import { useMissions } from '../hooks/useMissions';

function MissionBoard() {
  const { missions, loading } = useMissions('user123', {
    category: 'Backend',
    status: 'open'
  });
  
  if (loading) return <div>Carregando missões...</div>;
  
  return (
    <div>
      {missions.map(m => (
        <div key={m.id}>{m.title}</div>
      ))}
    </div>
  );
}
```

### Casos de uso

- Filtrar missões por categoria
- Listar missões abertas
- Listar missões completadas do usuário

---

## useActiveContracts

**Arquivo:** `src/hooks/useActiveContracts.ts`

Obtém contratos ativos (missões em progresso) do usuário.

### Assinatura

```typescript
function useActiveContracts(userId: string): {
  contracts: ActiveContract[];
  loading: boolean;
  totalEarnings: number;
}
```

### Uso

```typescript
import { useActiveContracts } from '../hooks/useActiveContracts';

function ContractsList({ userId }: { userId: string }) {
  const { contracts, loading, totalEarnings } = useActiveContracts(userId);
  
  return (
    <div>
      <p>Recompensa total: {totalEarnings} XP + Dracmas</p>
      {contracts.map(c => (
        <div key={c.id}>
          <h4>{c.missionId}</h4>
          <p>Prazo: {c.deadline}</p>
        </div>
      ))}
    </div>
  );
}
```

### Casos de uso

- Mostrar missões que o usuário está fazendo
- Calcular ganho potencial
- Alertar sobre prazos próximos

---

## useUserData

**Arquivo:** `src/hooks/useUserData.ts`

Obtém dados completos do usuário (tier, XP, perfil, etc).

### Assinatura

```typescript
function useUserData(userId: string): {
  user: User | null;
  loading: boolean;
  error?: Error;
  refresh: () => Promise<void>;
}
```

### Uso

```typescript
import { useUserData } from '../hooks/useUserData';

function UserProfile({ userId }: { userId: string }) {
  const { user, loading, refresh } = useUserData(userId);
  
  if (loading) return <div>Carregando perfil...</div>;
  if (!user) return <div>Usuário não encontrado</div>;
  
  return (
    <div>
      <h2>{user.email}</h2>
      <p>Tier: {user.tier}</p>
      <p>XP: {user.xp}</p>
      <button onClick={refresh}>Atualizar</button>
    </div>
  );
}
```

### Casos de uso

- Exibir perfil do usuário
- Mostrar tier e XP
- Verificar se é admin
- Refrescar dados após ação

---

## useProjectStats

**Arquivo:** `src/hooks/useProjectStats.ts`

Obtém estatísticas de um projeto específico.

### Assinatura

```typescript
function useProjectStats(projectId: string): {
  stats: {
    totalMembers: number;
    completedMissions: number;
    totalBudget: number;
    progress: number;        // 0-100
  };
  loading: boolean;
}
```

### Uso

```typescript
import { useProjectStats } from '../hooks/useProjectStats';

function ProjectOverview({ projectId }: { projectId: string }) {
  const { stats, loading } = useProjectStats(projectId);
  
  return (
    <div>
      <p>Membros: {stats.totalMembers}</p>
      <p>Missões Completadas: {stats.completedMissions}</p>
      <div className="w-full bg-gray-200">
        <div style={{width: `${stats.progress}%`}}>
          {stats.progress}%
        </div>
      </div>
    </div>
  );
}
```

### Casos de uso

- Dashboard do projeto
- Mostrar progresso geral
- Listar membros ativos

---

## useProjectTeamMembers

**Arquivo:** `src/hooks/useProjectTeamMembers.ts`

Lista membros de um projeto com seus dados.

### Assinatura

```typescript
function useProjectTeamMembers(projectId: string): {
  members: (User & { role: 'leader' | 'member' })[];
  loading: boolean;
}
```

### Uso

```typescript
import { useProjectTeamMembers } from '../hooks/useProjectTeamMembers';

function TeamList({ projectId }: { projectId: string }) {
  const { members, loading } = useProjectTeamMembers(projectId);
  
  return (
    <div>
      {members.map(m => (
        <div key={m.uid}>
          <p>{m.email}</p>
          <span>{m.role === 'leader' ? '👑' : '⚔️'}</span>
        </div>
      ))}
    </div>
  );
}
```

### Casos de uso

- Mostrar equipe do projeto
- Identificar líder
- Adicionar/remover membros

---

## useTransactions

**Arquivo:** `src/hooks/useTransactions.ts`

Obtém histórico de transações Dracmas do usuário.

### Assinatura

```typescript
function useTransactions(userId: string, limit?: number): {
  transactions: DracmaTransaction[];
  loading: boolean;
  total: number;
}
```

### Uso

```typescript
import { useTransactions } from '../hooks/useTransactions';

function TransactionHistory({ userId }: { userId: string }) {
  const { transactions, loading } = useTransactions(userId, 10);
  
  return (
    <div>
      {transactions.map(t => (
        <div key={t.id}>
          <p>{t.description}</p>
          <p className={t.amount > 0 ? 'text-green-500' : 'text-red-500'}>
            {t.amount > 0 ? '+' : ''}{t.amount}
          </p>
          <p>{new Date(t.timestamp).toLocaleDateString()}</p>
        </div>
      ))}
    </div>
  );
}
```

### Casos de uso

- Extrato bancário
- Auditoria de transações
- Relatórios financeiros

---

## useNotifications

**Arquivo:** `src/hooks/useNotifications.ts`

Obtém notificações do usuário (conquistas, convites, etc).

### Assinatura

```typescript
function useNotifications(userId: string): {
  notifications: Notification[];
  unread: number;
  markAsRead: (id: string) => Promise<void>;
}
```

### Uso

```typescript
import { useNotifications } from '../hooks/useNotifications';

function NotificationBell({ userId }: { userId: string }) {
  const { unread, notifications, markAsRead } = useNotifications(userId);
  
  return (
    <div>
      <span className="badge">{unread}</span>
      {notifications.map(n => (
        <div 
          key={n.id}
          onClick={() => markAsRead(n.id)}
        >
          {n.message}
        </div>
      ))}
    </div>
  );
}
```

### Casos de uso

- Badge de notificações
- Alertas de novas missões
- Conquistas desbloqueadas

---

## Pattern: Usar Hooks

### ✅ Correto

```typescript
function MyComponent() {
  const { data, loading } = useSomeHook('id123');
  
  if (loading) return <Skeleton />;
  
  return <div>{data.name}</div>;
}
```

### ✅ Correto: Combinar múltiplos hooks

```typescript
function Dashboard({ userId }: { userId: string }) {
  const { user, loading: userLoading } = useUserData(userId);
  const { balance, loading: balanceLoading } = useEconomy(userId);
  const { missions, loading: missionsLoading } = useMissions(userId);
  
  const loading = userLoading || balanceLoading || missionsLoading;
  
  if (loading) return <Spinner />;
  
  return (
    <div>
      <h1>{user?.email}</h1>
      <p>Saldo: {balance}</p>
      <p>Missões: {missions.length}</p>
    </div>
  );
}
```

### ❌ Evitar: Chamar hooks condicionalmente

```typescript
// ❌ ERRADO - Ordem de hooks pode mudar!
function BadComponent({ showStats }: { showStats: boolean }) {
  if (showStats) {
    const { stats } = useProjectStats('proj123'); // ❌
  }
  const { user } = useUserData('user123');
}

// ✅ CORRETO
function GoodComponent({ showStats }: { showStats: boolean }) {
  const { stats } = useProjectStats('proj123');
  const { user } = useUserData('user123');
  
  if (!showStats) return null;
  // ... usar stats
}
```

---

## Checklist ao Criar Novo Hook

- [ ] Nome começa com `use` (ex: `useMyData`)
- [ ] Usar `useState` e `useEffect` corretamente
- [ ] Fazer cleanup de listeners com `return` em `useEffect`
- [ ] Retornar objeto com `{ data, loading, error }`
- [ ] Documentar com comentários JSDoc
- [ ] Testar em componente antes de generalizar
- [ ] Salvar em `src/hooks/`
- [ ] Exportar em índice (se houver)

---

**Última atualização:** 2026-07-02
