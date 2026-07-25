# 📖 Guia de Leitura - Ordem Recomendada

Você chegou em um projeto novo. **Por onde começar?**

Este guia te leva do zero a entender tudo o que precisa.

---

## 📚 Documentação Criada

| Doc | Tempo | Para Quem? | O Quê? |
|-----|-------|-----------|--------|
| **DOCUMENTATION.md** | 15 min | Todos | Visão geral do projeto |
| **SETUP_DEVELOPMENT.md** | 20 min | Devs | Como rodar localmente |
| **FLOWS.md** | 25 min | Devs | Fluxos principais (autenticação, economia, missões) |
| **TYPES_GUIDE.md** | 10 min | Devs | Tipos TypeScript do projeto |
| **HOOKS_GUIDE.md** | 15 min | Devs | Custom hooks e como usar |
| **SERVICES_GUIDE.md** | 15 min | Devs | Serviços e chamadas HTTP |
| **COMPONENTS_GUIDE.md** | 20 min | Devs | Componentes React |

**Total:** ~90 minutos para entender tudo

---

## 🎯 Guias de Leitura por Perfil

### 👤 Se você é um novo desenvolvedor

**Tempo total: ~2 horas**

#### Dia 1 (1 hora)

```
1. Leia DOCUMENTATION.md (15 min)
   - O que é TYTO.club?
   - Stack técnico
   - Conceitos principais
   - Estrutura de pastas
   
2. Leia SETUP_DEVELOPMENT.md (20 min)
   - Setup inicial
   - Rode npm run dev:full
   - Acesse http://localhost:5173
   - Faça login
   
3. Explore a UI (15 min)
   - Dashboard
   - Missões
   - Projetos
   - Economia
   
4. Abra o código em VS Code (10 min)
   - Navegue pelos arquivos
   - Ache src/App.tsx
   - Ache src/pages/Dashboard.tsx
```

#### Dia 2 (1 hora)

```
1. Leia TYPES_GUIDE.md (10 min)
   - UserTier, Mission, DracmaTransaction
   - Compreenda os tipos principais
   
2. Leia HOOKS_GUIDE.md (15 min)
   - useEconomy, useMissions, useUserData
   - Veja como hooks carregam dados
   
3. Leia FLOWS.md (20 min)
   - Entenda fluxo de autenticação
   - Entenda fluxo de economia
   - Entenda fluxo de missões
   
4. Explore código (15 min)
   - Abra src/App.tsx → veja useEffect de autenticação
   - Abra src/hooks/useEconomy.ts → veja como funciona
   - Abra src/services/economyService.ts → veja API calls
```

#### Dia 3 (tarefas reais)

```
1. Se adicionar feature:
   - Leia COMPONENTS_GUIDE.md
   - Leia SERVICES_GUIDE.md
   - Implemente! 💪
   
2. Se consertar bug:
   - Reproduza o bug
   - Procure código com Ctrl+Shift+F
   - Verifique fluxo em FLOWS.md
   - Fix!
```

---

### 👨‍💼 Se você é Product Manager / Designer

**Tempo total: ~30 minutos**

```
1. Leia DOCUMENTATION.md (15 min)
   - Entenda conceitos
   - Veja estrutura de dados
   
2. Explore a UI (15 min)
   - Navegue como usuário
   - Teste fluxos
   - Tome notas
```

---

### 🏗️ Se você vai fazer deploy/infra

**Tempo total: ~45 minutos**

```
1. Leia SETUP_DEVELOPMENT.md (20 min)
   - Setup inicial
   - Variáveis de ambiente
   - Firebase config
   
2. Leia FLOWS.md (15 min)
   - Entenda dependências
   - Backend, Firestore, Real-time updates
   
3. Setup Firebase (10 min)
   - Crie projeto em console.firebase.google.com
   - Configure Firestore rules
   - Crie credenciais service account
```

---

## 🗺️ Mapa Mental do Projeto

```
TYTO.club (Plataforma de Gamificação)
│
├─ Frontend (React)
│  ├─ Pages (Login, Dashboard, Missions, Projects)
│  ├─ Components (Cards, Modals, Lists)
│  ├─ Hooks (useEconomy, useMissions, etc)
│  └─ Services (firebase, economy, missions)
│
├─ Backend (Express)
│  └─ Routes (/api/economy, /api/missions)
│     └─ Middleware (auth validation)
│
├─ Data (Firestore)
│  ├─ /users
│  ├─ /missions
│  ├─ /projects
│  ├─ /activeContracts
│  └─ /transactions
│
└─ Real-time (Firestore Listeners)
   └─ onSnapshot para todos os dados
```

---

## 🎓 Conceitos Fundamentais

Se você tem dúvida sobre algo, procure aqui:

### Tiers (Hierarquia)
- **O quê:** Níveis de usuário baseados em XP
- **Onde:** `src/constants/registry.ts`
- **Docs:** DOCUMENTATION.md → "User Tiers"

### Missões
- **O quê:** Tarefas que usuários completa para ganhar XP/Dracmas
- **Onde:** `src/services/missionService.ts`
- **Docs:** FLOWS.md → "Fluxo 2: Criar Missão"

### Economia (Dracmas)
- **O quê:** Moeda interna do sistema
- **Onde:** `src/services/economyService.ts`
- **Docs:** FLOWS.md → "Fluxo 1: Compra", "Fluxo 3: Taxa Mensal"

### Real-time Updates
- **O quê:** Dados atualizam automaticamente quando mudam no Firestore
- **Como:** Firestore `onSnapshot()` listeners
- **Docs:** HOOKS_GUIDE.md

### Autenticação
- **O quê:** Login com Firebase Auth
- **Onde:** `src/App.tsx`, `src/pages/Login.tsx`
- **Docs:** FLOWS.md → "Fluxo 0: Autenticação"

### Componentes
- **O quê:** Blocos de UI reutilizáveis
- **Onde:** `src/components/`
- **Docs:** COMPONENTS_GUIDE.md

### Hooks
- **O quê:** Funções que compartilham estado entre componentes
- **Onde:** `src/hooks/`
- **Docs:** HOOKS_GUIDE.md

---

## 🔍 Como Procurar por Coisas

### Quero entender como **login** funciona

```
1. Busque em FLOWS.md → "Fluxo 0: Autenticação"
2. Abra src/App.tsx → procure onAuthStateChanged
3. Abra src/pages/Login.tsx
4. Siga o fluxo
```

### Quero adicionar **novo formulário**

```
1. Leia COMPONENTS_GUIDE.md
2. Crie arquivo em src/components/
3. Importe em página apropriada
4. Use estilos Tailwind
5. Use tipos TypeScript
```

### Quero entender **economia**

```
1. Leia TYPES_GUIDE.md → "TransactionType"
2. Leia FLOWS.md → "Fluxo 2: Compra"
3. Abra src/services/economyService.ts
4. Abra src/hooks/useEconomy.ts
```

### Quero consertar **bug em página**

```
1. Identifique página em src/pages/
2. Procure componentes usados
3. Procure hooks usados
4. Adicione console.log() para debug
5. Veja Network tab para requests HTTP
6. Verifique Firestore Console
```

### Quero ver **dados em tempo real**

```
1. Abra Firebase Console
2. Firestore Database → veja collections
3. Clique em documento
4. Veja campo em tempo real mudar
```

---

## 🚀 Primeiras Tarefas Recomendadas

Se você quer começar a trabalhar:

### Fácil (1-2 horas)

1. **Adicionar campo no perfil**
   - Edite `src/pages/UserProfile.tsx`
   - Adicione novo campo em Firestore
   - Update firestore.rules

2. **Criar novo componente UI**
   - Crie `src/components/MyComponent.tsx`
   - Use em alguma página
   - Estilize com Tailwind

3. **Adicionar nova constant**
   - Edite `src/constants/registry.ts`
   - Use em componente

### Médio (3-5 horas)

4. **Criar nova página**
   - Crie `src/pages/MyPage.tsx`
   - Adicione rota em `src/App.tsx`
   - Adicione link em navbars

5. **Adicionar novo filtro em missões**
   - Edite `src/components/MissionBoard.tsx`
   - Adicione novo parâmetro de filtro
   - Teste com dados

### Difícil (1-2 dias)

6. **Criar novo fluxo (ex: staking)**
   - Crie serviço em `src/services/`
   - Crie componente
   - Crie rota API em `server/routes/`
   - Leia FLOWS.md primeiro!

7. **Adicionar integração ClickUp**
   - Estude `app/api/clickup/tasks/route.ts`
   - Estenda com novos endpoints

---

## 📞 Referência Rápida de Arquivos

### Se você precisa de...

```
Tipos de dados
  → src/types/economy.ts, src/types/specialRoles.ts

Configurações constantes
  → src/constants/registry.ts, src/constants/economy.ts

Dados em tempo real
  → src/hooks/use*.ts

Chamadas HTTP
  → src/services/*.ts

Componentes
  → src/components/

Páginas
  → src/pages/

Backend
  → server/routes/, server/middleware/

Firestore config
  → firestore.rules, src/services/firebase.ts

Styles
  → tailwind.config.js, src/index.css
```

---

## ❓ FAQ Rápido

**P: Como adiciono uma nova missão?**
R: Abra `src/components/CreateMissionModal.tsx` → Entenda fluxo em FLOWS.md → "Fluxo 4"

**P: Como adiciono novo tipo de transação?**
R: Edite `src/types/economy.ts` → `TransactionType` → Adicione novo tipo

**P: Como adiciono novo tier?**
R: Edite `src/constants/registry.ts` → `USER_TIERS` → Adicione novo tier

**P: Como vejo dados do banco em tempo real?**
R: Firebase Console → Firestore Database → Veja collections/documentos

**P: Como debugo um hook?**
R: Adicione `console.log()` dentro do `useEffect` → Abra browser console (F12)

**P: Como adiciono novo endpoint backend?**
R: Crie arquivo em `server/routes/` → Registre em `server/index.ts` com `app.use()`

---

## 🎓 Próximos Passos

Após entender o código:

```
1. Rode npm run dev:full localmente
2. Faça login
3. Navegue pela app
4. Abra DevTools (F12)
5. Procure por um arquivo mencionado aqui
6. Leia o código
7. Faça mudança pequena
8. Veja funcionar em tempo real
9. Celebre! 🎉
```

---

## 📞 Dúvidas?

Procure em ordem:

1. **Este arquivo** (GUIDES.md)
2. **Documentação específica** (DOCUMENTATION.md, TYPES_GUIDE.md, etc)
3. **Código** (abra arquivo e leia)
4. **Firebase Console** (veja dados reais)
5. **DevTools** (debugar no browser)

---

**Última atualização:** 2026-07-02

**Versão:** 1.0.0 - Documentação Completa

**Tempo recomendado de leitura:** ~2-3 horas
