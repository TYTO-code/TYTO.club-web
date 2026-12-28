# 📋 Guia de Tipos e Interfaces

## Overview

Todos os tipos TypeScript estão centralizados em `src/types/`. Use-os para garantir type-safety em todo o código.

---

## User Types

### `UserTier` (enum de strings)

```typescript
type UserTier = 
  | 'Omni' | 'Renovek' | 'Dominus' | 'Invictus' | 'Kyrios'
  | 'Monarca' | 'Suserano' | 'Senhor da Guerra'
  | 'Lorde' | 'Dom' | 'Comandante'
  | 'Centurião' | 'Oficial' | 'Legionário Desafiante'
  | 'Mestre de Armas' | 'Veterano' | 'Armeiro'
  | 'Escudeiro' | 'Neófito';
```

**Uso:** Definir tier de um usuário
```typescript
const userTier: UserTier = 'Monarca';
```

**Localização:** `src/constants/registry.ts`

---

### `TierDetail` (interface)

```typescript
interface TierDetail {
  name: UserTier;           // Nome do tier
  xp: string;              // XP formatado (ex: "1.000.000")
  icon: LucideIcon;        // Ícone Lucide
  color: string;           // Classe Tailwind (ex: "text-cyan-300")
  desc: string;            // Descrição curta
  longDesc: string;        // Descrição longa
  perks: string[];         // Benefícios/perks
}
```

**Uso:**
```typescript
const tier: TierDetail = USER_TIERS['Monarca'];
console.log(tier.perks); // ['Poder de banimento...', ...]
```

**Localização:** `src/constants/registry.ts`

---

## Mission Types

### `MissionCategory` (enum de strings)

```typescript
type MissionCategory = 
  | 'Infra' 
  | 'Backend' 
  | 'IA' 
  | 'Frontend' 
  | 'Comercial' 
  | 'Arquitetura' 
  | 'Segurança';
```

**Localização:** `src/constants/registry.ts`

---

### `CategoryDetail` (interface)

```typescript
interface CategoryDetail {
  id: MissionCategory;
  label: string;           // Nome formatado (ex: "Inteligência Artificial (IA)")
  description: string;     // Descrição da categoria
}
```

**Localização:** `src/constants/registry.ts`

---

## Economy Types

### `TransactionType` (enum de strings)

```typescript
type TransactionType = 
  | 'mission_reward'       // Completou missão
  | 'p2p_transfer'         // Transferência entre usuários
  | 'purchase'             // Compra na loja
  | 'staking';             // Aplicação em staking
```

**Localização:** `src/types/economy.ts`

---

### `DracmaTransaction` (interface)

```typescript
interface DracmaTransaction {
  id: string;
  amount: number;                              // Valor da transação
  type: TransactionType;                       // Tipo de transação
  timestamp: Date;                             // Quando aconteceu
  description: string;                         // Descrição (ex: "Missão: Refatorar Auth")
  status: 'completed' | 'pending' | 'failed'; // Status
}
```

**Uso:**
```typescript
const transaction: DracmaTransaction = {
  id: 'txn_123',
  amount: 100,
  type: 'mission_reward',
  timestamp: new Date(),
  description: 'Missão: Refatorar Auth',
  status: 'completed'
};
```

**Localização:** `src/types/economy.ts`

---

## Special Roles Types

```typescript
interface SpecialRole {
  id: string;
  name: string;            // Nome do cargo
  icon: LucideIcon;        // Ícone Lucide
  description: string;     // O que faz
  requirements: string[];  // Requisitos para ter
  benefits: string[];      // Benefícios
}
```

**Localização:** `src/types/specialRoles.ts`

---

## Padrões de Uso

### ✅ Correto: Usar tipos genéricos do Firebase

```typescript
import { User as FirebaseUser } from 'firebase/auth';

function handleUser(user: FirebaseUser | null) {
  if (user) {
    console.log(user.uid);
  }
}
```

### ✅ Correto: Centralizar tipos customizados

```typescript
// types/user.ts
export interface AppUser {
  uid: string;
  email: string;
  tier: UserTier;
  xp: number;
}

// Em outro arquivo
import { AppUser } from '../types/user';
const user: AppUser = {...};
```

### ❌ Evitar: `any` type

```typescript
// ❌ Ruim
function getData(data: any) {
  return data.value;
}

// ✅ Bom
interface DataType {
  value: number;
}
function getData(data: DataType) {
  return data.value;
}
```

---

## Type Guards

```typescript
// Validar se é UserTier válido
function isValidTier(value: unknown): value is UserTier {
  const validTiers: UserTier[] = ['Omni', 'Renovek', ..., 'Neófito'];
  return typeof value === 'string' && validTiers.includes(value);
}

// Usar em validação
if (isValidTier(tierInput)) {
  // Agora TypeScript sabe que é UserTier
  const tier: UserTier = tierInput;
}
```

---

## Checklist ao Criar Novo Tipo

- [ ] Adicionar em `src/types/` com arquivo específico
- [ ] Exportar corretamente (`export interface`, `export type`)
- [ ] Documentar campos com comentários
- [ ] Usar em pelo menos um serviço/hook
- [ ] Não deixar tipos genéricos (`any`, `object`, etc)

---

**Última atualização:** 2026-07-02
