# 📚 Índice de Documentação Completa

**Bem-vindo ao TYTO.club! Comece por aqui.**

---

## 🎯 Começar Rápido (5 min)

**Se você tem apenas 5 minutos, leia isto:**

TYTO.club é uma plataforma de gamificação em comunidade com:

- 👥 **Usuários com tiers** (hierarquia de ranks)
- 💰 **Economia interna** com Dracmas (moeda)
- 🎖️ **Missões** que usuários fazem para ganhar XP/Dracmas
- 👨‍💼 **Projetos** que líderes criam e gerenciam
- 📊 **Dashboard** com estatísticas
- 🏆 **Achievements** (conquistas)

**Stack:**
- Frontend: React 19 + TypeScript + Vite + Tailwind
- Backend: Express (Node.js)
- Database: Firebase Firestore
- Auth: Firebase Auth

**Para rodar:**
```bash
npm install
npm run dev:full  # Frontend + Backend
```

Depois acesse `http://localhost:5173`

---

## 📖 Documentação por Tipo

### 📘 Conceitual (Entender o projeto)

| Doc | Leia se você quer... |
|-----|-------------------|
| [DOCUMENTATION.md](DOCUMENTATION.md) | **Visão geral** do projeto, conceitos principais, arquitetura, stack |
| [GUIDES.md](GUIDES.md) | **Guia de leitura** recomendado, ordem de aprendizado |
| [FLOWS.md](FLOWS.md) | **Entender fluxos principais**: autenticação, economia, missões, projetos |

### 🛠️ Técnico (Implementar)

| Doc | Leia se você quer... |
|-----|-------------------|
| [SETUP_DEVELOPMENT.md](SETUP_DEVELOPMENT.md) | **Rodar localmente**, setup inicial, troubleshooting |
| [TYPES_GUIDE.md](TYPES_GUIDE.md) | **Tipos TypeScript** do projeto, interfaces, type guards |
| [HOOKS_GUIDE.md](HOOKS_GUIDE.md) | **Custom hooks**, como usar, padrões, state management |
| [SERVICES_GUIDE.md](SERVICES_GUIDE.md) | **Serviços**, chamadas HTTP, Firebase operations |
| [COMPONENTS_GUIDE.md](COMPONENTS_GUIDE.md) | **Componentes React**, padrões, lista de componentes |

---

## 🚀 Por Onde Começar?

### 👶 Se você é novo no projeto

**Recomendado: 2-3 horas**

```
1. Leia GUIDES.md (este arquivo!)
2. Leia DOCUMENTATION.md (15 min)
3. Rode npm run dev:full e explore UI (15 min)
4. Leia SETUP_DEVELOPMENT.md (20 min)
5. Leia FLOWS.md (30 min)
6. Leia TYPES_GUIDE.md + HOOKS_GUIDE.md (30 min)
7. Abra código e explore!
```

### 🏃 Se você precisa fazer uma tarefa agora

**Recomendado: Procure em ordem**

```
1. Procure "palavra-chave" em DOCUMENTATION.md
2. Se for autenticação/economia → veja FLOWS.md
3. Se for adicionar componente → veja COMPONENTS_GUIDE.md
4. Se for chamada HTTP → veja SERVICES_GUIDE.md
5. Se for dados em tempo real → veja HOOKS_GUIDE.md
```

### 👨‍💼 Se você é PM/Designer

**Recomendado: 30 min**

```
1. Leia DOCUMENTATION.md (15 min)
2. Navegue pela app em http://localhost:5173 (15 min)
```

### 🏗️ Se você vai fazer deploy

**Recomendado: 1 hora**

```
1. Leia SETUP_DEVELOPMENT.md (20 min)
2. Leia FLOWS.md → entenda dependências (30 min)
3. Configure Firebase (10 min)
```

---

## 📁 Estrutura de Documentos

```
Raiz do projeto
├── DOCUMENTATION.md         ← 📘 COMECE AQUI (visão geral)
├── GUIDES.md               ← 📖 Índice + guia de leitura
├── SETUP_DEVELOPMENT.md    ← 🛠️ Setup e troubleshooting
├── FLOWS.md                ← 🔄 Fluxos principais do sistema
├── TYPES_GUIDE.md          ← 📋 Tipos TypeScript
├── HOOKS_GUIDE.md          ← 🪝 Custom hooks
├── SERVICES_GUIDE.md       ← 🔧 Serviços
├── COMPONENTS_GUIDE.md     ← 🧩 Componentes React
│
└── src/                    ← Código-fonte
    ├── App.tsx
    ├── pages/
    ├── components/
    ├── services/
    ├── hooks/
    ├── types/
    └── ...
```

---

## 🎯 Tópicos Comuns

### Quero entender...

| Tópico | Doc | Seção |
|--------|-----|-------|
| **O que é TYTO?** | DOCUMENTATION.md | "O que é TYTO.club?" |
| **Stack técnico** | DOCUMENTATION.md | "Stack Técnico" |
| **Estrutura de pastas** | DOCUMENTATION.md | "Estrutura de Pastas" |
| **Como funciona login** | FLOWS.md | "Fluxo 1: Autenticação" |
| **Sistema de economia** | FLOWS.md | "Fluxo 2: Economia" |
| **Como criar missão** | FLOWS.md | "Fluxo 4: Criar Missão" |
| **Tipos de dados** | TYPES_GUIDE.md | Todos |
| **Como usar hooks** | HOOKS_GUIDE.md | "Pattern: Usar Hooks" |
| **Componentes disponíveis** | COMPONENTS_GUIDE.md | "Componentes Principais" |
| **Como rodar localmente** | SETUP_DEVELOPMENT.md | "Executar Projeto" |
| **Setup Firebase** | SETUP_DEVELOPMENT.md | "Configure Firestore Rules" |
| **Erros comuns** | SETUP_DEVELOPMENT.md | "⚠️ Troubleshooting" |

---

## 🔍 Cheat Sheet Rápido

### Executar

```bash
npm install              # Instalar dependências
npm run dev:full         # Frontend + Backend
npm run dev              # Apenas Frontend
npm run server           # Apenas Backend
npm run build            # Build para produção
```

### Variáveis de Ambiente

```env
# .env.local (nunca versionar!)
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
# ... mais em SETUP_DEVELOPMENT.md
```

### Estrutura Importante

```
src/
├── App.tsx              # Autenticação + rotas
├── pages/               # Páginas
├── components/          # Componentes
├── services/            # Lógica de API
├── hooks/               # Estado compartilhado
├── types/               # TypeScript types
└── constants/           # Configurações

server/
├── index.ts             # Express app
├── routes/              # Endpoints HTTP
└── middleware/          # Autenticação
```

### Principais Conceitos

```
UserTier           → Nível de usuário (Omni, Neófito, etc)
Mission            → Tarefa que ganha XP/Dracmas
Dracmas            → Moeda interna
ActiveContract     → Missão em progresso
Project            → Agrupamento de missões
DracmaTransaction  → Histórico econômico
```

---

## 💡 Padrões do Projeto

### Component

```typescript
interface Props { title: string; }
export default function MyComponent({ title }: Props) {
  return <div>{title}</div>;
}
```

### Hook

```typescript
export const useMyData = (id: string) => {
  const [data, setData] = useState(null);
  useEffect(() => { /* load */ }, [id]);
  return { data, loading };
};
```

### Service

```typescript
async function myFunction(data: any) {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/endpoint', { headers });
  return res.json();
}
```

### Type

```typescript
interface MyType {
  id: string;
  value: number;
}
```

---

## 🚦 Status dos Docs

| Doc | Status | Última Atualização |
|-----|--------|-------------------|
| DOCUMENTATION.md | ✅ Completo | 2026-07-02 |
| GUIDES.md | ✅ Completo | 2026-07-02 |
| SETUP_DEVELOPMENT.md | ✅ Completo | 2026-07-02 |
| FLOWS.md | ✅ Completo | 2026-07-02 |
| TYPES_GUIDE.md | ✅ Completo | 2026-07-02 |
| HOOKS_GUIDE.md | ✅ Completo | 2026-07-02 |
| SERVICES_GUIDE.md | ✅ Completo | 2026-07-02 |
| COMPONENTS_GUIDE.md | ✅ Completo | 2026-07-02 |

---

## ❓ FAQ

**P: Por onde começo?**
R: Leia DOCUMENTATION.md (15 min) → depois GUIDES.md → escolha seu caminho

**P: Como rodo o projeto?**
R: `npm install` → `npm run dev:full` → http://localhost:5173

**P: Onde estão os tipos?**
R: `src/types/` ou veja TYPES_GUIDE.md

**P: Como faço API call?**
R: Veja SERVICES_GUIDE.md → use funções já existentes ou crie nova

**P: Como uso dados em tempo real?**
R: Use hooks em `src/hooks/` → veja HOOKS_GUIDE.md

**P: Qual editor recomendado?**
R: VS Code + Extensões (abra `.vscode/extensions.json`)

**P: Tenho erro, o que fazer?**
R: Veja SETUP_DEVELOPMENT.md → "⚠️ Troubleshooting"

---

## 🎓 Aprendizado Progressivo

### Nível 1: Iniciante (1-2 dias)

- [x] Entender conceitos (DOCUMENTATION.md)
- [x] Rodar projeto localmente (SETUP_DEVELOPMENT.md)
- [x] Explorar UI e fluxos
- [x] Ler FLOWS.md
- [ ] Próximo: adicionar campo simples

### Nível 2: Intermediário (1 semana)

- [x] Adicionar novo componente (COMPONENTS_GUIDE.md)
- [x] Criar nova página
- [x] Entender hooks (HOOKS_GUIDE.md)
- [x] Entender types (TYPES_GUIDE.md)
- [ ] Próximo: criar novo serviço HTTP

### Nível 3: Avançado (2+ semanas)

- [x] Criar novo fluxo (FLOWS.md)
- [x] Backend routes (SERVICES_GUIDE.md)
- [x] Firestore queries otimizadas
- [x] Real-time updates
- [ ] Próximo: optimizar performance

---

## 📞 Contatos / Referências

- **Firebase Docs:** https://firebase.google.com/docs
- **React Docs:** https://react.dev
- **TypeScript:** https://www.typescriptlang.org
- **Tailwind:** https://tailwindcss.com
- **Vite:** https://vitejs.dev

---

## 🎉 Pronto?

```
┌─────────────────────────────────────────────┐
│                                             │
│  Você está pronto para trabalhar no código! │
│                                             │
│  1. Rode: npm run dev:full                  │
│  2. Leia: DOCUMENTATION.md                  │
│  3. Escolha uma tarefa                      │
│  4. Comece a codar!                         │
│                                             │
└─────────────────────────────────────────────┘
```

---

**Versão:** 1.0.0 - Documentação Completa
**Data:** 2026-07-02
**Tempo Total de Leitura:** ~90 minutos
**Confiança:** Máxima ✅

Bem-vindo ao TYTO.club! 🚀
