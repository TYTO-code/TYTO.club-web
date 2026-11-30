# Onboarding do membro novo

Leva quem acabou de entrar do primeiro acesso ao "momento aha" com o menor atrito possível.

## Ativação

**Perfil completo + primeira missão aceita** (decisão do Dayvid, 30/11/2026).

- Perfil completo = foto + pelo menos uma tecnologia + um link (GitHub, LinkedIn ou site).
- Missão aceita = existe algum contrato do membro em `user_missions`.

Os dois itens são conferidos pela `TYTO.club-API` a cada leitura; o site não consegue marcá-los.

## Fluxo

1. **Boas-vindas** (`WelcomeModal`): promessa de valor em uma frase, "Começar tour" e "Pular".
2. **Duas perguntas** (objetivo e experiência), todas puláveis. O objetivo vira uma sugestão no checklist.
3. **Tour com spotlight** (`ProductTour`, Driver.js): 5 passos no Domus (Dracmas, contratos, conquistas,
   áreas de trabalho, ajuda), com Voltar, Próximo e Pular, teclado (setas, Esc). Alvo invisível (celular)
   = balão centralizado.
4. **Checklist de ativação** (`ActivationChecklist`, no Domus): barra de progresso, 4 itens (perfil,
   1ª missão, tour, explorar o mapa), persistente e escondível; volta pelo menu de ajuda.
5. **Telas vazias** com "comece por aqui": contratos ativos e missões concluídas (levam a `/missions`).
6. **Dica de primeira visita** (`FirstVisitTip`): uma vez por funcionalidade (missões, mapa, carteira,
   projetos, duelos, estudos), gravada na conta.

Menu de ajuda (`HelpMenu`, ícone "?" na barra): Refazer tour, Guia completo (tutorial de 11 passos em
`/configuracoes#tutorial`), Mostrar primeiros passos e Recomeçar boas-vindas.

## Quem vê

Só contas criadas a partir de `ONBOARDING_LAUNCH_AT` (API, `src/domain/onboarding.ts`: 30/11/2026 00:00
de Brasília). Conta antiga não vê nada sozinha; pode rever o tour pelo menu de ajuda (sem gravar nada) ou
"Recomeçar boas-vindas", que a inclui no fluxo (`optedIn`). Conta de Mercador não vê.

## Onde está

| O quê | Onde |
| --- | --- |
| Estrutura (etapas, itens, tour, dicas) | `src/data/onboarding.ts` (cópia das listas da API) |
| Textos pt/en/es | `src/content/onboarding.ts` |
| Regras puras + testes | `src/utils/onboarding.ts`, `src/utils/onboarding.test.ts` |
| Chamadas à API | `src/services/onboardingService.ts` |
| Estado compartilhado | `src/hooks/useOnboarding.tsx` (provider em `App.tsx`) |
| Telas | `src/components/onboarding/` |
| Visual do tour (tokens, Medieval) | fim de `src/styles/base.scss` |
| API | `TYTO.club-API`: `/api/onboarding`, `onboarding_progress/{uid}` (só a API acessa) |

Alvos do tour são `data-onboarding="<alvo>"` no Domus (`economy`, `contracts`, `achievements`,
`shortcuts`) e no botão de ajuda (`help`). Passo novo = entrada em `TOUR_STEPS` + texto nos três idiomas
+ o atributo no elemento.

## Métricas

`onboarding_started`, `onboarding_completed` e `activation_reached` a API registra sozinha (transição de
status e ativação conferida). `step_viewed` e `step_skipped` o site manda (`POST /api/onboarding/events`,
com o id do passo). Tudo vira o contador `tyto_onboarding_eventos_total{evento, tipo}` no `/metrics` da
API (Grafana Cloud), sem identificar pessoa. As datas de início, fim e ativação ficam no progresso de cada
membro (`startedAt`, `finishedAt`, `activationReachedAt`).

## Como testar

1. Suba a API e o site (`npm run dev` nos dois).
2. Entre com uma conta criada hoje (ou use "?" → Recomeçar boas-vindas com qualquer conta).
3. No Domus: boas-vindas → perguntas → tour → checklist. Abra `/missions` e `/mapa-polis` para ver as dicas
   e o item do mapa marcado.
4. Complete o perfil (foto, tecnologia, link) e aceite uma missão: o checklist mostra "Pronto!".

**Resetar o onboarding de um membro**: o próprio membro usa "?" → Recomeçar boas-vindas
(`DELETE /api/onboarding/me`). Para outro membro, apague o documento `onboarding_progress/{uid}` no
console do Firestore (conta nova volta a ver tudo; conta antiga deixa de ver).

Verificação visual sem Firebase real: skill `verificar-visual`, com a API simulada.
