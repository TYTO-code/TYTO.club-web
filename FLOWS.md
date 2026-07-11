# 🔄 Guia de Fluxos Principais

## Overview

Documentação dos fluxos críticos do sistema. Leia antes de entender o código.

---

## Fluxo 1: Autenticação

### Diagrama

```
Usuário clica em Login
    ↓
Entra em /login (Login.tsx)
    ↓
Insere email/senha
    ↓
Firebase.auth.signInWithEmailAndPassword()
    ↓
Sucesso: Token gerado
    ↓
App.tsx: onAuthStateChanged() detecta usuário
    ↓
setUser(currentUser) → re-render
    ↓
Firestore: Carrega /users/{uid} com onSnapshot()
    ↓
setUserData(docSnap.data())
    ↓
Verifica cobrança mensal
    ↓
Loading = false → Dashboard aparece
    ↓
Routes privadas agora funcionam
```

### Código Chave

**Inicialização (App.tsx):**
```typescript
useEffect(() => {
  const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
    setUser(currentUser);
    
    if (currentUser) {
      const userDocRef = doc(db, "users", currentUser.uid);
      unsubscribeData = onSnapshot(userDocRef, async (docSnap) => {
        const data = docSnap.data();
        
        // Verifica cobrança mensal
        const now = new Date();
        const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
        
        if (data.lastMonthlyFee !== currentMonth && now.getDate() >= 8) {
          await applyMonthlyFee(currentUser.uid);
        }
        
        setUserData(data);
        setLoading(false);
      });
    }
  });
}, []);
```

### Componentes Envolvidos

| Arquivo | Responsabilidade |
|---------|-----------------|
| `src/pages/Login.tsx` | Formulário de login |
| `src/App.tsx` | Verifica estado de autenticação |
| `src/services/firebase.ts` | Configuração Firebase |

### Pontos de Falha

- ❌ Usuário sem conexão
- ❌ Email/senha incorretos
- ❌ Documento de usuário não existe no Firestore
- ❌ Token expirado

### Proteção de Rotas

```typescript
// Em App.tsx Routes
<Route 
  path="/" 
  element={user ? <Dashboard userData={userData} /> : <Navigate to="/login" />}
/>
```

---

## Fluxo 2: Economia (Compra de Item)

### Diagrama

```
Usuário clica em "Comprar"
    ↓
Modal/Componente chama: purchaseItem(userId, itemId, price)
    ↓
economyService.ts valida autenticação
    ↓
Obtém token Firebase com getAuthHeaders()
    ↓
POST /api/economy/purchase
    ↓
Backend (server/routes/economy.ts):
  1. Valida token
  2. Valida usuário existir
  3. Valida saldo >= price
  4. Deduz de /users/{userId}.dracmas
  5. Cria transação em /transactions/{txnId}
  6. Adiciona ao inventário (se aplicável)
    ↓
Response: { success: true, newBalance: 900 }
    ↓
Frontend: useEconomy detecta mudança em tempo real
    ↓
UI atualiza automaticamente (Firestore onSnapshot)
    ↓
Toast notifica "Compra realizada!"
```

### Código Chave

**Frontend (economyService.ts):**
```typescript
export const purchaseItem = async (userId: string, itemId: string, price: number) => {
  const response = await fetch(
    `/api/economy/purchase`,
    {
      method: "POST",
      headers: await getAuthHeaders(),  // Inclui Bearer token
      body: JSON.stringify({ userId, itemId, price })
    }
  );

  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
};
```

**Backend (server/routes/economy.ts):**
```typescript
router.post('/purchase', authMiddleware, async (req, res) => {
  const { userId, itemId, price } = req.body;
  
  // Validações
  const userDoc = await admin.firestore().doc(`users/${userId}`).get();
  if (!userDoc.exists) return res.status(404).json({ error: 'User not found' });
  
  const balance = userDoc.data().dracmas;
  if (balance < price) return res.status(400).json({ error: 'Insufficient balance' });
  
  // Executar compra
  const batch = admin.firestore().batch();
  
  // Deduz saldo
  batch.update(userDoc.ref, { 
    dracmas: balance - price 
  });
  
  // Registra transação
  batch.set(admin.firestore().collection('transactions').doc(), {
    userId,
    amount: -price,
    type: 'purchase',
    timestamp: new Date(),
    status: 'completed'
  });
  
  await batch.commit();
  res.json({ success: true, newBalance: balance - price });
});
```

### Componentes Envolvidos

| Arquivo | Responsabilidade |
|---------|-----------------|
| `src/pages/Marketplace.jsx` | UI para compras |
| `src/services/economyService.ts` | Chamadas HTTP |
| `src/hooks/useEconomy.ts` | Observa saldo em tempo real |
| `server/routes/economy.ts` | Valida e executa transação |

### Real-time Updates

```typescript
// useEconomy.ts
export const useEconomy = (userId: string) => {
  const [balance, setBalance] = useState<number>(0);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'users', userId), (doc) => {
      setBalance(doc.data()?.dracmas || 0);  // ← Firestore notifica aqui!
    });
    return () => unsubscribe();
  }, [userId]);

  return { balance, loading };
};
```

---

## Fluxo 3: Taxa Mensal (Monthly Fee)

### Diagrama

```
App.tsx inicializa (a cada load)
    ↓
useEffect em App.tsx verifica:
  1. Usuário está autenticado?
  2. Dia de hoje >= 8?
  3. lastMonthlyFee !== currentMonth?
    ↓
Se SIM em todas:
  Chama applyMonthlyFee(userId)
    ↓
POST /api/economy/monthly-fee
    ↓
Backend:
  1. Valida token
  2. Formata mês atual (YYYY-MM)
  3. Se lastMonthlyFee != mês atual:
     - Deduz 100 Dracmas
     - Registra transação "monthly_fee"
     - Atualiza lastMonthlyFee
    ↓
Response: { charged: true, newBalance: 900 }
    ↓
Firestore atualiza automaticamente
    ↓
Próxima execução não cobra (mesmo mês)
```

### Pontos Importantes

1. **Sem cobrança dupla:** Campo `lastMonthlyFee` previne
2. **Verifica todo dia:** Mas só cobra a partir do dia 8
3. **Silent:** Não mostra modal, apenas registra
4. **Automático:** Sem ação do usuário

### Código Chave

**App.tsx:**
```typescript
const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

const shouldCharge = now.getDate() >= 8 && data.lastMonthlyFee !== currentMonth;

if (shouldCharge) {
  try {
    await applyMonthlyFee(currentUser.uid);
  } catch (error) {
    console.error("Error applying monthly fee:", error);
  }
}
```

### Constantes

```typescript
// src/constants/economy.ts
export const MONTHLY_FEE = 100;
export const CHARGE_DAY = 8;
```

---

## Fluxo 4: Criar Missão

### Diagrama

```
Líder de projeto clica "Nova Missão"
    ↓
CreateMissionModal abre
    ↓
Preenche:
  - Título
  - Categoria
  - Descrição
  - Público/Privado
  - Recompensa em Dracmas
    ↓
Clica em "Criar"
    ↓
Frontend valida:
  1. Título não vazio
  2. Recompensa > 0
  3. Criador tem Dracmas suficientes
    ↓
Chama: createMissionWithRewardPool(missionData, userId, rewardDracmas)
    ↓
Backend:
  1. Valida autenticação
  2. Valida saldo (>=rewardDracmas)
  3. Cria doc em /missions/{newId}
  4. Deduz Dracmas do criador
  5. Cria pool de recompensas
  6. Registra transação
    ↓
Response: { missionId: "mission_123" }
    ↓
Toast: "Missão criada com sucesso!"
    ↓
Modal fecha
    ↓
Missão aparece no MissionBoard
```

### Modelo de Dados (Missão)

```typescript
{
  id: "mission_123",
  title: "Refatorar Auth",
  description: "Sistema de autenticação",
  category: "Backend",
  createdBy: "user_abc",
  createdAt: 2026-07-02T10:30:00Z,
  isPublic: true,
  projectId: null,                    // Se privada, qual projeto?
  minTier: "Centurião",
  rewardXp: 100,
  rewardDracmas: 250,
  status: "open",
  rewardPool: 250,                    // Total a distribuir
  completedBy: []                     // UIDs que completaram
}
```

### Fluxo de Recompensas

```
Quando usuário completa missão:

1. Recebe: rewardXp + proporcional do rewardPool
2. rewardPool se distribui entre todos que completarem
3. Exemplo:
   - Pool: 250 Dracmas
   - 5 pessoas completam
   - Cada uma: 50 Dracmas

4. Múltiplos completadores é permitido!
```

### Componentes Envolvidos

| Arquivo | Responsabilidade |
|---------|-----------------|
| `src/components/CreateMissionModal.tsx` | UI do modal |
| `src/services/missionService.ts` | Chamadas HTTP |
| `src/hooks/useMissions.ts` | Carrega missões |

---

## Fluxo 5: Completar Missão

### Diagrama

```
Usuário vê missão no MissionBoard
    ↓
Clica em "Pegar Missão"
    ↓
Cria ActiveContract:
  - missionId: "mission_123"
  - userId: "user_456"
  - startDate: agora
  - deadline: startDate + 7 dias (padrão)
  - status: "in_progress"
    ↓
Aparece em ActiveContracts
    ↓
Usuário trabalha...
    ↓
Clica em "Completar Missão"
    ↓
Frontend valida:
  1. Contrato existe
  2. Ainda não completado
  3. Tier é válido
    ↓
Chama: completeMission(missionId, userId)
    ↓
Backend:
  1. Valida contrato
  2. Calcula recompensa:
     - XP: mission.rewardXp
     - Dracmas: mission.rewardPool / num_completadores
  3. Atualiza usuario:
     - xp += rewardXp
     - dracmas += dracmasGanhos
     - Verifica mudança de tier
  4. Registra transação
  5. Marca contrato como completo
    ↓
Response: { xpGained: 100, dracmasGained: 50 }
    ↓
LevelUpModal aparece (se mudou de tier)
    ↓
Notificação: "Ganhou 100 XP + 50 Dracmas!"
    ↓
Missão move para completedMissions
```

### Mudança de Tier

```
Se após missão: newXP >= nextTier.requiredXP
  
  1. Altera userData.tier
  2. Mostra LevelUpModal com novo tier
  3. Aplica novos perks
  4. Envia notificação
  5. Atualiza UI automaticamente
```

---

## Fluxo 6: Projeto (Projeto Privado)

### Diagrama

```
Usuário clica "Novo Projeto"
    ↓
CreateProjectModal abre
    ↓
Preenche:
  - Nome
  - Descrição
  - Budget (Dracmas iniciais)
    ↓
Backend:
  1. Cria /projects/{newId}
  2. Seta leader = userId
  3. Seta members = [userId]
  4. Seta budget = amount
  5. Deduz Dracmas do criador
    ↓
Projeto criado!
    ↓
Líder pode:
  - Criar missões privadas (visible only to members)
  - Convidar membros
  - Alocar budget
  - Ver dashboard com stats
```

### Missões de Projeto

```
Quando líder cria missão COM projectId:
  - isPublic = false
  - projectId = "proj_123"
  - Só membros do projeto veem
  - Reward sai do project.budget
```

---

## Transferência P2P (Peer to Peer)

### Diagrama

```
Usuário A clica em "Transferir"
    ↓
DonateModal abre
    ↓
Insere:
  - Email do usuário B
  - Quantidade de Dracmas
    ↓
Valida:
  1. Email existe
  2. Não transferir para si mesmo
  3. Saldo >= quantidade
    ↓
Chama: transferDracmas(toUserId, amount)
    ↓
Backend:
  1. Deduz de A
  2. Adiciona a B
  3. Cria 2 transações (uma para cada)
    ↓
Response: { success: true, ... }
    ↓
Toast: "100 Dracmas enviados!"
    ↓
Ambos os saldos atualizam em tempo real
```

---

## Diagrama Geral do Sistema

```
┌─────────────────────────────────────────────────────────┐
│                    FRONTEND (React)                      │
│                                                          │
│  Pages (Login, Dashboard, Missions, Projects, etc)      │
│       ↓                                                  │
│  Components (Cards, Modals, Lists)                      │
│       ↓                                                  │
│  Hooks (useEconomy, useMissions, useUserData, etc)      │
│       ↓                                                  │
│  Services (api.ts, economyService.ts, etc)              │
│                                                          │
└────────────────┬────────────────────────────────────────┘
                 │ HTTP + WebSocket (Firestore)
                 ↓
┌─────────────────────────────────────────────────────────┐
│                  BACKEND (Express)                       │
│                                                          │
│  Routes (/api/economy, /api/missions, etc)              │
│       ↓                                                  │
│  Middleware (auth, validation)                          │
│       ↓                                                  │
│  Business Logic                                         │
│       ↓                                                  │
│  Firebase Admin SDK                                     │
│                                                          │
└────────────────┬────────────────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────────────────┐
│              FIREBASE (Firestore + Auth)                │
│                                                          │
│  /users/{uid}           → Dados do usuário              │
│  /missions/{id}         → Missões                       │
│  /projects/{id}         → Projetos                      │
│  /transactions/{id}     → Histórico                     │
│  /activeContracts/{id}  → Contratos em progresso       │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

---

## Checklist de Implementação

Ao adicionar novo fluxo:

- [ ] Documentar no FLOWS.md
- [ ] Desenhar diagrama (ASCII art)
- [ ] Listar componentes envolvidos
- [ ] Listar pontos de falha
- [ ] Adicionar validações frontend e backend
- [ ] Usar transações (batch) quando múltiplos docs
- [ ] Testar casos de erro
- [ ] Testar real-time updates
- [ ] Adicionar testes unitários

---

**Última atualização:** 2026-07-02
