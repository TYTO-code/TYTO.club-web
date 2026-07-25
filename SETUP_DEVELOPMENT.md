# 🚀 Setup e Desenvolvimento

## 🛠️ Setup Inicial

### Pré-requisitos

```bash
# Necessário
- Node.js 18+
- npm ou yarn
- Git
- Conta Firebase (com projeto criado)
```

### 1. Clone o repositório

```bash
git clone https://github.com/TYTO-code/TYTO.club.git
cd TYTO.club
```

### 2. Instale dependências

```bash
npm install
```

### 3. Configure variáveis de ambiente

Crie `.env.local` na raiz do projeto:

```env
# Firebase (obtenha em https://console.firebase.google.com)
VITE_FIREBASE_API_KEY=sua_api_key
VITE_FIREBASE_AUTH_DOMAIN=seu_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=seu_project_id
VITE_FIREBASE_STORAGE_BUCKET=seu_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=seu_sender_id
VITE_FIREBASE_APP_ID=seu_app_id
VITE_FIREBASE_MEASUREMENT_ID=seu_measurement_id
```

**Como obter essas informações:**

1. Acesse [Firebase Console](https://console.firebase.google.com)
2. Selecione seu projeto
3. Clique em "Configurações do Projeto" (⚙️)
4. Abra a aba "Geral"
5. Role para "Seus apps" → Selecione o Web app
6. Copie o objeto `firebaseConfig`

### 4. Configure Firebase Admin (Backend)

Crie `server/serviceAccountKey.json`:

```json
{
  "type": "service_account",
  "project_id": "seu_project_id",
  "private_key_id": "...",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "firebase-adminsdk-xxx@seu_project.iam.gserviceaccount.com",
  "client_id": "...",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "..."
}
```

**Como obter:**

1. Firebase Console → Projeto
2. ⚙️ Configurações → "Contas de Serviço"
3. Selecione "Firebase Admin SDK"
4. Clique "Gerar nova chave privada"
5. Salve como `server/serviceAccountKey.json`

### 5. Configure Firestore Rules

No Firebase Console:

1. Firestore Database → Regras
2. Copie o conteúdo de `firestore.rules`
3. Cole no editor

Exemplo:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read: if request.auth.uid == uid;
      allow write: if request.auth.uid == uid;
    }
  }
}
```

---

## 🏃 Executar Projeto

### Desenvolvimento (Frontend + Backend)

```bash
npm run dev:full
```

Isso executa simultaneamente:
- ✅ Frontend: `http://localhost:5173`
- ✅ Backend: `http://localhost:3001`

### Apenas Frontend

```bash
npm run dev
```

Frontend em `http://localhost:5173`

### Apenas Backend

```bash
npm run server
```

Backend em `http://localhost:3001`

### Build para Produção

```bash
npm run build
```

Gera `dist/` com assets estáticos.

### Preview do Build

```bash
npm run preview
```

Simula produção localmente.

---

## 📝 Estrutura de Pastas (Detalhada)

```
TYTO.club/
├── src/
│   ├── App.tsx                 # Componente raiz + rotas
│   ├── main.tsx                # Entry point
│   ├── index.css               # Estilos globais
│   │
│   ├── pages/                  # Páginas (rotas)
│   │   ├── Dashboard.tsx       # Home, visão geral
│   │   ├── Missions.tsx        # Board de missões
│   │   ├── Projects.tsx        # Meus projetos
│   │   ├── Members.tsx         # Diretório de usuários
│   │   ├── Marketplace.jsx     # Loja virtual
│   │   ├── Hierarquia.tsx      # Visualização de tiers
│   │   ├── SpecialRoles.tsx    # Cargos especiais
│   │   ├── ProjectDashboard.tsx # Dashboard projeto específico
│   │   └── Login.tsx           # Autenticação
│   │
│   ├── components/             # Componentes reutilizáveis
│   │   ├── ui/                 # UI base (Button, Card, etc)
│   │   ├── navbars.tsx         # Menu horizontal
│   │   ├── BottomNav.tsx       # Menu mobile
│   │   ├── EconomyPanel.tsx    # Saldo e transações
│   │   ├── MissionBoard.tsx    # Lista de missões
│   │   ├── CreateMissionModal.tsx
│   │   ├── CreateProjectModal.tsx
│   │   ├── ActiveContracts.tsx # Contratos em progresso
│   │   ├── AdminPanel.tsx      # Painel admin
│   │   ├── UserProfile.tsx     # Perfil do usuário
│   │   └── project-dashboard/  # Componentes do projeto
│   │       ├── ProjectDashboardHeader.tsx
│   │       ├── ProjectDashboardTabs.tsx
│   │       └── ...
│   │
│   ├── services/               # Lógica de negócio
│   │   ├── firebase.ts         # Config Firebase
│   │   ├── economyService.ts   # Operações econômicas
│   │   ├── missionService.ts   # Gerenciamento missões
│   │   └── api.ts              # Chamadas HTTP genéricas
│   │
│   ├── hooks/                  # Custom React hooks
│   │   ├── useEconomy.ts       # Saldo Dracmas
│   │   ├── useMissions.ts      # Carregar missões
│   │   ├── useActiveContracts.ts
│   │   ├── useUserData.ts      # Dados do usuário
│   │   ├── useProjectStats.ts
│   │   └── ...
│   │
│   ├── types/                  # TypeScript types
│   │   ├── economy.ts          # Tipos econômicos
│   │   ├── specialRoles.ts     # Tipos de cargos
│   │   └── ...
│   │
│   ├── constants/              # Constantes e configs
│   │   ├── registry.ts         # Tiers, categorias
│   │   ├── economy.ts          # MONTHLY_FEE, etc
│   │   ├── achievementsList.ts
│   │   └── roles.ts
│   │
│   ├── utils/                  # Funções utilitárias
│   │   ├── ranks.ts            # Cálculos de tier
│   │   ├── tierValidation.ts   # Validação de tier
│   │   └── ...
│   │
│   ├── config/
│   │   └── projectCodex.ts     # Configurações globais
│   │
│   ├── assets/                 # Imagens, fonts, etc
│   │   └── ...
│
├── server/
│   ├── index.ts                # Entry point servidor
│   ├── firebaseAdmin.ts        # Inicializar admin SDK
│   │
│   ├── routes/
│   │   ├── economy.ts          # POST/GET economia
│   │   └── ...
│   │
│   ├── middleware/
│   │   └── auth.ts             # Validar token Firebase
│   │
│   └── serviceAccountKey.json  # ⚠️ Não versionar!
│
├── app/
│   └── api/                    # API routes (Vite)
│       └── clickup/
│           └── tasks/
│               └── route.ts
│
├── public/                     # Assets públicos
│
├── DOCUMENTATION.md            # 📚 Este documento!
├── TYPES_GUIDE.md              # 📋 Guia de tipos
├── HOOKS_GUIDE.md              # 🪝 Guia de hooks
├── SERVICES_GUIDE.md           # 🔧 Guia de serviços
├── COMPONENTS_GUIDE.md         # 🧩 Guia de componentes
├── FLOWS.md                    # 🔄 Fluxos principais
│
├── package.json                # Dependências
├── vite.config.ts              # Config Vite
├── tsconfig.json               # Config TypeScript
├── tailwind.config.js          # Config Tailwind
├── eslint.config.js            # Config ESLint
├── firestore.rules             # Firestore Security Rules
│
└── .env.local                  # ⚠️ Variáveis (local!)
```

---

## 🧪 Desenvolvimento

### Adicionar Nova Página

1. Crie `src/pages/MyPage.tsx`:

```typescript
export default function MyPage() {
  return <div>Minha página</div>;
}
```

2. Adicione rota em `src/App.tsx`:

```typescript
<Route path="/my-page" element={<MyPage />} />
```

3. Acesse em `http://localhost:5173/my-page`

### Adicionar Novo Componente

1. Crie `src/components/MyComponent.tsx`:

```typescript
interface MyComponentProps {
  title: string;
}

export default function MyComponent({ title }: MyComponentProps) {
  return <div>{title}</div>;
}
```

2. Importe e use em qualquer página:

```typescript
import MyComponent from '../components/MyComponent';

<MyComponent title="Hello" />
```

### Adicionar Novo Hook

1. Crie `src/hooks/useMyData.ts`:

```typescript
import { useState, useEffect } from 'react';

export const useMyData = (id: string) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Carregar dados
    setLoading(false);
  }, [id]);

  return { data, loading };
};
```

2. Use em componente:

```typescript
import { useMyData } from '../hooks/useMyData';

function MyComponent({ id }: { id: string }) {
  const { data, loading } = useMyData(id);
  
  if (loading) return <div>Carregando...</div>;
  return <div>{data}</div>;
}
```

### Adicionar Novo Serviço

1. Crie `src/services/myService.ts`:

```typescript
import { auth } from './firebase';

async function getAuthHeaders() {
  const user = auth.currentUser;
  if (!user) throw new Error("Not authenticated");
  const token = await user.getIdToken();
  return {
    "Authorization": `Bearer ${token}`,
    "Content-Type": "application/json"
  };
}

export async function myFunction(data: any) {
  const response = await fetch('/api/my-endpoint', {
    method: 'POST',
    headers: await getAuthHeaders(),
    body: JSON.stringify(data)
  });

  if (!response.ok) throw new Error('Failed');
  return response.json();
}
```

---

## 🔍 Debugging

### React DevTools

1. Instale [React DevTools](https://chrome.google.com/webstore/detail/react-developer-tools)
2. Abra DevTools (F12)
3. Aba "Components" para inspecionar estado e props

### Firestore Spy

1. Firebase Console → Firestore Database
2. Veja dados em tempo real
3. Teste queries

### Console Logs

```typescript
// Frontend
console.log('Debug:', data);
console.error('Erro:', error);

// Backend
console.log('Server debug:', data);
```

### Network Inspector

1. DevTools → Network
2. Filtre por XHR/Fetch
3. Veja requests e responses

---

## ⚠️ Troubleshooting

### Erro: "Usuário não autenticado"

**Causa:** Token Firebase expirado ou não incluído

**Solução:**
```typescript
// Certifique-se que getAuthHeaders() é chamado
const headers = await getAuthHeaders();
```

### Erro: "Firebase not initialized"

**Causa:** `firebase.ts` não foi carregado

**Solução:** Certifique-se que `App.tsx` importa tudo:
```typescript
import { auth, db } from './services/firebase';
```

### Dados não atualizam em tempo real

**Causa:** `onSnapshot` não está observando

**Solução:** Use hooks como `useEconomy` que já fazem isso

### Build falha com erros TypeScript

**Solução:** Execute `npm run build` localmente antes de fazer push:
```bash
npm run build
```

### Porta 5173 já em uso

**Solução:** Use porta diferente:
```bash
npm run dev -- --port 3000
```

---

## 📊 Monitoramento

### Firestore Quotes

Firebase oferece uso grátis limitado:

- **Leitura:** 50.000/dia
- **Escrita:** 20.000/dia
- **Exclusão:** 20.000/dia

**Como reduzir:**

1. Usar queries específicas (não fetch tudo)
2. Usar paginação
3. Cache no frontend

### Performance

Use React DevTools Profiler:

1. DevTools → Profiler
2. Clique em Record
3. Interaja com a app
4. Veja quais componentes renderizam

---

## 🔒 Segurança

### Nunca versionar:

- `.env.local` (variáveis privadas)
- `server/serviceAccountKey.json` (chave admin)
- Senhas ou tokens

Adicione ao `.gitignore`:

```gitignore
.env.local
.env
server/serviceAccountKey.json
node_modules/
dist/
```

### Firestore Rules

Sempre validar no backend:

```typescript
// ❌ Nunca confiar só no frontend
function sendMoney(amount: number) {
  // Frontend pode falsificar
}

// ✅ Sempre validar no backend
router.post('/transfer', authMiddleware, (req, res) => {
  // Backend valida tudo
});
```

---

## 📚 Referências Úteis

| Recurso | Link |
|---------|------|
| Firebase Docs | https://firebase.google.com/docs |
| React Docs | https://react.dev |
| TypeScript | https://www.typescriptlang.org |
| Tailwind CSS | https://tailwindcss.com |
| Vite | https://vitejs.dev |
| Express | https://expressjs.com |

---

## ✅ Checklist Pré-deploy

- [ ] Variáveis `.env.local` configuradas
- [ ] `server/serviceAccountKey.json` salvo e gitignored
- [ ] Firestore rules atualizadas
- [ ] Sem `console.log` desnecessários
- [ ] Sem erros de build: `npm run build`
- [ ] Testar fluxo completo: login → criar missão → completar
- [ ] Testar real-time updates
- [ ] Testar taxa mensal
- [ ] Testar transações P2P
- [ ] Firestore quotes OK

---

**Última atualização:** 2026-07-02
