# App mobile TYTO (Flutter) — escopo e arquitetura

## Decisões
- **Flutter** (Android + iOS, um código). Sem publicar nas lojas por enquanto: só build local/APK de teste.
- **Login**: Firebase Auth (e-mail/senha, o mesmo do site). O app manda o ID token como `Authorization: Bearer` para a **API única** (`VITE_API_URL` do site). Nenhum serviço novo, nenhum custo fixo novo.
- **Dados**: REST da TYTO.club-API onde existe rota; Firestore direto (SDK) onde o site já faz isso e as regras já protegem.
- **Repositório**: novo, `tyto-mobile` (pedir ao Dayvid para criar e adicionar ao projeto). Código pronto em `/mnt/project-files/mobile/tyto_mobile`.

## Primeiro recorte
| Tela | Fonte | Observação |
|---|---|---|
| Login | Firebase Auth | e-mail/senha |
| Perfil e patente | `GET /api/users/me` | nome, XP, Dracmas, patente, barra até a próxima (escala 400 × 4^(n−2), cópia de `constants/tiers.ts`) |
| Projetos | `GET /api/projects` | lista; filtra no app os projetos em que o usuário é membro |
| Notificações | Firestore `notifications` (`userId == uid`) | já permitido pelas `firestore.rules`; marcar como lida (`read: true`) |

## Fora do recorte (próximos)
Missões, economia/extrato, duelos, eleições, push (FCM — gratuito, mas exige gatilho no servidor), mapa das Pólis.

## Identidade visual
Tema escuro: fundo `#020617`, cartões `white/3%` com borda `white/10%`, acentos violeta/ciano/esmeralda/rosa, rótulos em caixa alta com espaçamento, títulos `w900`.

## Riscos / pontos de atenção
- Patentes têm **cópia** no app (`tiers.dart`): entra na regra das "quatro cópias que mudam juntas" (agora cinco); `scripts/checar-patentes.mjs` deveria cobri-la.
- `GET /api/projects` hoje devolve todos os projetos a qualquer autenticado; o filtro por membro no app é só de exibição. Ideal: filtrar no servidor.
- App Check (se ativado no Firebase) exigirá configurar provedor no app.
- Verificado aqui: `flutter analyze` sem problemas, 3 testes de patente passando, e as telas renderizadas no navegador (prints em `prints/`) com dados fictícios. Login e chamadas reais à API não foram testados (precisam do Firebase do projeto e da URL da API).

## Rota de projetos do app
`GET /api/projects?mine=true` (TYTO.club-API, branch `claude/project-thread-h09q7k`) devolve só os projetos do usuário. O app ainda filtra no cliente; trocar a chamada para `?mine=true` quando essa rota for ao ar.
