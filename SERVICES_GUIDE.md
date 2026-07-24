# 🔧 Guia de Serviços

## Overview

Serviços encapsulam lógica de negócio e integração com APIs/Firebase. Estão em `src/services/`.

---

## firebase.ts

**Localização:** `src/services/firebase.ts`

Configuração e inicialização do Firebase.

### Exporta

```typescript
export const auth: Auth;              // Firebase Auth instance
export const db: Firestore;           // Firestore database instance
```

### Uso

```typescript
import { auth, db } from '../services/firebase';
import { getDoc, doc } from 'firebase/firestore';

// Usar auth para operações de autenticação
const user = auth.currentUser;

// Usar db para Firestore
const userDoc = await getDoc(doc(db, 'users', 'uid123'));
```

### Variáveis de Ambiente Necessárias

```env
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID
VITE_FIREBASE_APP_ID
VITE_FIREBASE_MEASUREMENT_ID
```

---

## economyService.ts

**Localização:** `src/services/economyService.ts`

Operações econômicas (compras, transferências, fees).

### Funções

#### `purchaseItem(userId, itemId, price)`

Compra um item na loja.

```typescript
async function purchaseItem(
  userId: string,
  itemId: string,
  price: number
): Promise<{ success: boolean; newBalance: number }>

// Uso
try {
  const result = await purchaseItem('user123', 'item_sword', 500);
  console.log('Novo saldo:', result.newBalance);
} catch (error) {
  console.error('Compra falhou:', error.message);
}
```

**O que faz:**
1. Valida se usuário tem Dracmas suficientes
2. Deduz valor da carteira
3. Registra transação
4. Atualiza inventário

**Erros possíveis:**
- "Saldo insuficiente"
- "Item não encontrado"
- "Usuário não autenticado"

---

#### `applyMonthlyFee(userId)`

Aplica a taxa mensal (100 Dracmas).

```typescript
async function applyMonthlyFee(userId: string): Promise<{ 
  charged: boolean; 
  newBalance: number;
}>

// Uso
try {
  const result = await applyMonthlyFee('user123');
  if (result.charged) {
    console.log('Taxa aplicada. Novo saldo:', result.newBalance);
  }
} catch (error) {
  console.error('Erro ao aplicar fee:', error.message);
}
```

**O que faz:**
1. Verifica se já foi cobrado esse mês
2. Se não, debita 100 Dracmas
3. Atualiza `lastMonthlyFee` para ano-mês atual
4. Registra transação

**Nota:** Chamado automaticamente em `App.tsx` a partir do dia 8

---

#### `transferDracmas(toUserId, amount)`

Transferência P2P de Dracmas.

```typescript
async function transferDracmas(
  toUserId: string,
  amount: number
): Promise<{ 
  success: boolean; 
  fromBalance: number;
  toBalance: number;
}>

// Uso
try {
  const result = await transferDracmas('user456', 100);
  console.log('Saldo destinatário agora:', result.toBalance);
} catch (error) {
  console.error('Transferência falhou:', error.message);
}
```

**O que faz:**
1. Valida se remetente tem Dracmas
2. Deduz de remetente
3. Adiciona a destinatário
4. Registra duas transações (uma para cada lado)

**Validações:**
- Usuário atual pode enviar
- Usuário alvo existe
- Não pode transferir para si mesmo
- Valor > 0

---

## missionService.ts

**Localização:** `src/services/missionService.ts`

Gerenciamento de missões.

### Funções

#### `createMissionWithRewardPool(missionData, userId, rewardAmount)`

Cria nova missão com pool de recompensas.

```typescript
async function createMissionWithRewardPool(
  missionData: {
    title: string;
    category: MissionCategory;
    description: string;
    isPublic: boolean;
    projectId?: string;
    minTier: UserTier;
    rewardXp: number;
    rewardDracmas: number;
    status: string;
  },
  userId: string,
  rewardDracmas: number
): Promise<{ missionId: string }>

// Uso
try {
  const { missionId } = await createMissionWithRewardPool(
    {
      title: 'Refatorar Auth',
      category: 'Backend',
      description: 'Sistema de autenticação',
      isPublic: true,
      minTier: 'Centurião',
      rewardXp: 100,
      rewardDracmas: 250,
      status: 'open'
    },
    'user123',
    250  // Deduz 250 da carteira do criador
  );
} catch (error) {
  console.error('Falha ao criar missão:', error.message);
}
```

**O que faz:**
1. Deduz `rewardDracmas` da carteira do criador
2. Cria documento em `/missions/{missionId}`
3. Cria pool de recompensas para distribuir entre completadores
4. Registra transação de saída

---

#### `completeMission(missionId, userId)`

Marca missão como completada e distribui rewards.

```typescript
async function completeMission(
  missionId: string,
  userId: string
): Promise<{ 
  xpGained: number;
  dracmasGained: number;
}>

// Uso
try {
  const rewards = await completeMission('mission_123', 'user456');
  console.log(`+${rewards.xpGained} XP`);
  console.log(`+${rewards.dracmasGained} Dracmas`);
} catch (error) {
  console.error('Erro ao completar:', error.message);
}
```

**O que faz:**
1. Valida se usuário pode completar (tier mínimo)
2. Distribui Dracmas do pool
3. Adiciona XP ao usuário
4. Atualiza tier se necessário
5. Registra conquista

---

## api.ts

**Localização:** `src/services/api.ts`

Chamadas HTTP genéricas com autenticação automática.

### Funções

#### `getAuthHeaders()`

Obtém headers com token Firebase.

```typescript
async function getAuthHeaders(): Promise<{
  'Content-Type': string;
  'Authorization': string;
}>

// Usa internamente em todas as chamadas
```

#### `fetchUser(userId)`

Obtém dados do usuário.

```typescript
async function fetchUser(userId: string): Promise<User>

// Uso
const user = await fetchUser('user123');
console.log(user.tier, user.xp);
```

#### `updateUser(userId, data)`

Atualiza dados do usuário.

```typescript
async function updateUser(userId: string, data: Partial<User>): Promise<void>

// Uso
await updateUser('user123', { tier: 'Lorde' });
```

---

## Padrões de Uso

### ✅ Correto: Tratamento de erros

```typescript
import { purchaseItem } from '../services/economyService';

async function buyItem() {
  try {
    const result = await purchaseItem('user123', 'item_1', 500);
    toast.success('Compra realizada!');
  } catch (error) {
    if (error instanceof Error) {
      toast.error(error.message);
    }
  }
}
```

### ✅ Correto: Usar em hooks

```typescript
function MyHook() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const result = await economyService.getBalance(userId);
        setData(result);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [userId]);

  return { data, loading };
}
```

### ❌ Evitar: Chamar serviço diretamente no componente

```typescript
// ❌ RUIM - sem try/catch, sem cleanup
function BadComponent() {
  const [balance, setBalance] = useState(0);
  
  // Isso vai ser chamado toda renderização!
  getBalance(userId).then(setBalance);
  
  return <div>{balance}</div>;
}

// ✅ BOM - usar hook
function GoodComponent() {
  const { balance } = useEconomy(userId);
  return <div>{balance}</div>;
}
```

---

## Backend API Routes

**Localização:** `server/routes/`

### POST `/api/economy/purchase`

```typescript
// Request
{
  userId: string;
  itemId: string;
  price: number;
}

// Response (200)
{
  success: true;
  newBalance: number;
  transaction: DracmaTransaction;
}

// Error (400)
{
  error: "Saldo insuficiente" | "Item não encontrado" | ...
}
```

### POST `/api/economy/monthly-fee`

```typescript
// Request
{ userId: string; }

// Response (200)
{
  charged: boolean;
  newBalance: number;
}
```

### POST `/api/economy/transfer`

```typescript
// Request
{
  toUserId: string;
  amount: number;
}

// Response (200)
{
  success: true;
  fromBalance: number;
  toBalance: number;
}
```

---

## Firebase Admin (Backend)

**Localização:** `server/firebaseAdmin.ts`

Operações administrativas do servidor.

### Funções

```typescript
// Atualizar documento
async function updateUserTier(userId: string, tier: UserTier) {
  await admin.firestore()
    .collection('users')
    .doc(userId)
    .update({ tier });
}

// Criar transação atômica
const batch = admin.firestore().batch();
batch.update(ref1, data1);
batch.update(ref2, data2);
await batch.commit();
```

**Nota:** Apenas servidor pode usar `firebase-admin`. Cliente usa `firebase` (CDK).

---

## Checklist ao Criar Novo Serviço

- [ ] Criar arquivo em `src/services/`
- [ ] Usar `async/await` para operações assíncronas
- [ ] Sempre adicionar autenticação (`getAuthHeaders()`)
- [ ] Tratamento de erro robusto
- [ ] Documentar com JSDoc
- [ ] Centralizar chamadas HTTP
- [ ] Não misturar lógica de UI
- [ ] Exportar funções, não classes
- [ ] Adicionar tipos TypeScript

---

**Última atualização:** 2026-07-02
