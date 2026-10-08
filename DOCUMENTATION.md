# 📚 Documentação Completa - TYTO.club

**Leia este documento antes de começar a trabalhar com o código.**

## 🎯 O que é TYTO.club?

TYTO.club é uma **plataforma de gamificação e gerenciamento de projetos em comunidade**. É um sistema onde:

- 👥 Usuários têm **perfis com níveis hierárquicos** (Tiers) baseados em XP e contribuições
- 💰 Existe uma **economia interna** com moeda fictícia **Dracmas**
- 🎖️ Há **missões** que usuários podem criar e completar para ganhar XP e Dracmas
- 👨‍💼 Usuários podem **liderar projetos** e formar equipes
- 📊 Sistema de **contrato ativo** com prazos e recompensas
- 🏆 **Achievements** (conquistas) para motivar usuários
- 📈 **Dashboard** personalizado com estatísticas

## 📋 Stack Técnico

| Camada | Tecnologia |
|--------|-----------|
| **Frontend** | React 19 + TypeScript + Vite |
| **Estilização** | Tailwind CSS + Radix UI |
| **Backend** | Express (Node.js) |
| **Banco de Dados** | Firebase Firestore |
| **Autenticação** | Firebase Auth |
| **Build** | TypeScript + Vite |

## 📁 Estrutura de Pastas

```
/src
  /components    → Componentes React reutilizáveis
  /pages         → Páginas (rotas principais)
  /services      → Lógica de integração com APIs e Firebase
  /hooks         → Custom React Hooks (estado compartilhado)
  /types         → Tipos e Interfaces TypeScript
  /constants     → Dados constantes (registries, configs)
  /utils         → Funções utilitárias
  /config        → Configurações do projeto
  /assets        → Imagens e recursos estáticos

/server
  /index.ts      → Servidor Express
  /routes        → Endpoints da API
  /middleware    → Autenticação, validação
  /firebaseAdmin → Operações admin do Firebase

/app
  /api           → Rotas API moderna (tipo API Routes)
```

## 🔑 Conceitos Principais

### 1. **User Tiers (Hierarquia)**
Cada usuário tem um tier que define seu nível na comunidade:

```
Omni → Renovek → Dominus → Invictus → Kyrios → Monarca → Suserano → ... → Neófito
(Máximo)                                              (Mínimo)
```

- Cada tier tem **XP mínimo required**
- Cada tier tem **perks (benefícios) únicos**
- Tiers são listados em `src/constants/registry.ts`

### 2. **Missões (Missions)**
Tarefas que usuários podem fazer:

```typescript
{
  id: string;
  title: string;
  description: string;
  category: 'Infra' | 'Backend' | 'IA' | 'Frontend' | 'Comercial' | 'Arquitetura' | 'Segurança';
  rewardXp: number;           // XP ganho ao completar
  rewardDracmas: number;      // Dracmas ganhos
  status: 'open' | 'assigned' | 'completed' | 'closed';
  isPublic: boolean;          // Visível para todos ou privada do projeto?
  minTier: UserTier;          // Tier mínimo para fazer a missão
  createdBy: string;          // UID do criador
  projectId?: string;         // Se privada, qual projeto?
}
```

### 3. **Economia (Dracmas)**
Moeda interna do sistema:

```typescript
{
  balance: number;                    // Saldo disponível
  transactions: DracmaTransaction[];  // Histórico
}

// Tipos de transação:
type TransactionType = 'mission_reward' | 'p2p_transfer' | 'purchase' | 'staking';
```

**Cobrança Mensal:**
- Todo 8º dia do mês, cobra-se uma **taxa de 100 Dracmas**
- Sistema verifica `lastMonthlyFee` para evitar dupla cobrança

### 4. **Projetos**
Agrupamento de missões com líder:

```typescript
{
  id: string;
  name: string;
  description: string;
  leader: string;           // UID do líder
  members: string[];        // UIDs dos membros
  budget: number;           // Dracmas disponíveis
  status: 'active' | 'paused' | 'completed';
}
```

### 5. **Active Contracts (Contratos Ativos)**
Missões que um usuário está fazendo:

```typescript
{
  id: string;
  userId: string;           // Quem está fazendo
  missionId: string;        // Qual missão
  startDate: Date;
  deadline: Date;
  status: 'in_progress' | 'completed' | 'abandoned';
  reward: {
    xp: number;
    dracmas: number;
  };
}
```

## 🔐 Fluxo de Autenticação

```
1. Usuário acessa /login
2. Faz login com Firebase Auth (email/senha ou social)
3. App verifica onAuthStateChanged() → setUser()
4. Se autenticado, carrega dados do Firestore → setUserData()
5. Routes privadas redirecionam para /login se !user
6. Usuário pode navegar pela aplicação
```

**Arquivo Principal:** `src/App.tsx`

## 💰 Fluxo de Economia

```
MISSÃO COMPLETADA
        ↓
    Backend valida
        ↓
    XP + Dracmas adicionados ao usuário
        ↓
    Transação registrada no histórico
        ↓
    Real-time update no Firestore (React observa)
        ↓
    UI atualiza automaticamente
```

**Serviço:** `src/services/economyService.ts`

## 📄 Rotas Principais

| Rota | Tipo | Descrição |
|------|------|-----------|
| `/login` | Pública | Página de login |
| `/hierarquia` | Pública | Mostra hierarquia de tiers |
| `/` | Privada | Dashboard principal (home) |
| `/missions` | Privada | Board de missões |
| `/projects` | Privada | Meus projetos |
| `/members` | Privada | Lista de membros da comunidade |
| `/marketplace` | Privada | Comprar itens com Dracmas |
| `/special-roles` | Privada | Cargos especiais |
| `/projects/:id` | Privada | Dashboard do projeto específico |

## 🪝 Hooks Personalizados

| Hook | O que faz | Uso |
|------|----------|-----|
| `useEconomy(userId)` | Obtém saldo de Dracmas | Mostrar saldo em tempo real |
| `useMissions(userId)` | Carrega missões do usuário | Listar missões |
| `useActiveContracts(userId)` | Carrega contratos ativos | Listar contratos em progresso |
| `useUserData(userId)` | Obtém dados do usuário | Perfil, tier, etc |
| `useProjectStats(projectId)` | Stats do projeto | Dashboard do projeto |
| `useProjectTeamMembers(projectId)` | Membros do projeto | Listar equipe |
| `useTransactions(userId)` | Histórico de transações | Extrato bancário |
| `useNotifications(userId)` | Notificações do usuário | Badges, alertas |

**Localização:** `src/hooks/`

## 🧩 Componentes Principais

| Componente | Localização | O que faz |
|----------|-------------|----------|
| `Navbars` | `src/components/` | Navegação horizontal (menu) |
| `BottomNav` | `src/components/` | Navegação mobile (footer) |
| `AdminPanel` | `src/components/` | Painel admin (usuários especiais) |
| `EconomyPanel` | `src/components/` | Mostra saldo e transações |
| `MissionBoard` | `src/components/` | Lista de missões disponíveis |
| `CreateMissionModal` | `src/components/` | Modal para criar nova missão |
| `CreateProjectModal` | `src/components/` | Modal para criar novo projeto |
| `ActiveContracts` | `src/components/` | Lista de contratos em progresso |
| `AchievementsList` | `src/components/` | Lista de achievements |
| `ProjectDashboardTabs` | `src/components/project-dashboard/` | Abas do dashboard do projeto |
| `UserProfile` | `src/components/` | Perfil do usuário |

**Localização:** `src/components/`

## 📄 Páginas (Pages)

| Página | Arquivo | Descrição |
|--------|---------|-----------|
| Home/Dashboard | `Dashboard.tsx` | Visão geral de missões completadas |
| Missões | `Missions.tsx` | Board de todas as missões |
| Projetos | `Projects.tsx` | Meus projetos e equipes |
| Membros | `Members.tsx` | Diretório de usuários |
| Marketplace | `Marketplace.jsx` | Loja virtual |
| Hierarquia | `Hierarquia.tsx` | Visualização dos tiers |
| Cargos Especiais | `SpecialRoles.tsx` | Funções especiais no sistema |
| Dashboard Projeto | `ProjectDashboard.tsx` | Detalhe de um projeto |
| Login | `Login.tsx` | Autenticação |

**Localização:** `src/pages/`

## 🔧 Serviços

| Serviço | O que faz | Métodos principais |
|---------|----------|-------------------|
| `firebase.ts` | Configuração Firebase | `auth`, `db` |
| `economyService.ts` | Operações econômicas | `purchaseItem()`, `transferDracmas()`, `applyMonthlyFee()` |
| `missionService.ts` | Gerenciamento de missões | `createMissionWithRewardPool()`, `completeMission()` |
| `api.ts` | Chamadas HTTP genéricas | `fetchUser()`, `updateUser()` |

**Localização:** `src/services/`

## 📦 Tipos Principais

```typescript
// User
interface User {
  uid: string;
  email: string;
  tier: UserTier;
  xp: number;
  dracmas: number;
  admin?: boolean;
  createdAt: Date;
}

// Mission
interface Mission {
  id: string;
  title: string;
  category: MissionCategory;
  rewardXp: number;
  rewardDracmas: number;
  status: 'open' | 'assigned' | 'completed';
  isPublic: boolean;
}

// Transaction
interface DracmaTransaction {
  id: string;
  amount: number;
  type: 'mission_reward' | 'p2p_transfer' | 'purchase' | 'staking';
  timestamp: Date;
  status: 'completed' | 'pending' | 'failed';
}
```

**Localização:** `src/types/`

## 🎨 Estilização

- **Framework:** Tailwind CSS
- **Componentes UI:** Radix UI (dialogs, modals)
- **Ícones:** Lucide React
- **Tema:** Dark mode com cores cyan/violeta/amber

**Configuração:** `tailwind.config.js`, `src/index.css`

## 🚀 Como Executar

```bash
# Instalação
npm install

# Desenvolvimento (Frontend + Backend simultâneo)
npm run dev:full

# Apenas Frontend
npm run dev

# Apenas Backend
npm run server

# Build produção
npm build

# Preview build
npm run preview
```

## 🔌 Variáveis de Ambiente

```env
# Firebase
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_MEASUREMENT_ID=
```

## 📡 API Backend

**Base URL:** `http://localhost:3001`

### Endpoints

```
POST /api/economy/purchase
  Body: { userId, itemId, price }
  
POST /api/economy/monthly-fee
  Body: { userId }
  
POST /api/economy/transfer
  Body: { toUserId, amount }
```

## 🐛 Debugging

1. **Firebase:** Abra [Firebase Console](https://console.firebase.google.com)
2. **Firestore:** Visualize dados em tempo real
3. **React DevTools:** Use extension do Chrome
4. **Console:** Procure por logs com `console.error()`, `console.log()`

## 📊 Estrutura de Dados Firestore

```
/users
  /{uid}
    - email
    - tier
    - xp
    - dracmas
    - lastMonthlyFee
    - completedMissions
    - activeContracts

/missions
  /{missionId}
    - title
    - description
    - category
    - rewardXp
    - rewardDracmas
    - status
    - createdBy
    - createdAt

/projects
  /{projectId}
    - name
    - leader
    - members
    - budget
    - status

/transactions
  /{transactionId}
    - userId
    - amount
    - type
    - timestamp
    - status
```

## 🤝 Padrões de Código

1. **Componentes:** Use `export default` ao final do arquivo
2. **Types:** Centralize em `src/types/`
3. **Constants:** Use `src/constants/`
4. **Services:** Agrupe lógica em `src/services/`
5. **Hooks:** Custom hooks em `src/hooks/`
6. **Estilos:** Use classes Tailwind direto no JSX

## 🚨 Pontos de Atenção

1. ⚠️ **Cobrança mensal:** Verificação automática todo dia 8
2. ⚠️ **Real-time updates:** Todos os dados usam Firestore onSnapshot()
3. ⚠️ **Autenticação:** Sempre validar `user` antes de usar
4. ⚠️ **Firestore Quotes:** Cuidado com reads ilimitados
5. ⚠️ **CORS:** Backend Express está configurado

---

**Última atualização:** 2026-07-02
**Versão:** 1.0.0
