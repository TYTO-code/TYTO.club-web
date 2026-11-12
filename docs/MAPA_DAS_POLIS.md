# Mapa das Pólis — conceito, decisões e roteiro

> Documento de produto do `/mapa-polis`. Quem for mexer no mapa (pessoa ou agente) lê isto primeiro:
> `.claude/rules/mapa-das-polis.md` resume as regras e `.claude/skills/evoluir-mapa/` diz *como* fazer.

## 1. Para que serve

O mapa existe por duas razões que andam juntas:

1. **Credibilidade e orgulho (para quem já é membro).** Ver o alcance da TYTO — Pólis em vários países, gente
   de verdade em cada ponto, a rede se movendo — dá a sensação de fazer parte de algo grande. Precisa
   **impressionar**: estética cuidada, rede que parece viva.
2. **Utilidade (para o membro agir).** O mapa é a porta de entrada para as Pólis e para o que acontece nelas
   (missões, eventos, projetos, Tribuno) e mostra onde cada equipe tem clientes.

Depois, a mesma base serve a **recrutamento** e à **credibilidade pública** (versão aberta, só pontos).

## 2. Fases

| Fase | Quem vê | O que entrega | Estado |
|---|---|---|---|
| 0 | membros | Globo de pontos; cada ponto é uma Pólis com ao menos um membro; lista acessível | **feito** (`claude/mapa-polis`) |
| 1 | membros | **Localização exata da Pólis** (cidade, no ponto exato, definida pelo Conselheiro ao criá-la) + **cartão da Pólis** | **feito**, com número de projetos no cartão; Pólis antigas são localizadas pelo Conselheiro (botão "localizar", com sugestão pelo nome da Pólis) |
| 2 | membros | **Motor de efeitos** modular (§4) + efeito de **missão concluída** + **conexão de desafio** (linha ativa até o desafio acabar) | **feito** (emissor único: `MapEventService` da API — o de duelo, `duelSync`, foi portado de `TYTO-duel`/`mapConnection.ts` em 2026-10) |
| 3 | membros | **Camada de equipes**: cidades onde cada equipe tem clientes, por cor; ponto repartido quando há várias equipes; efeito de **cliente novo** (ponto acende na cor da equipe) | **feito** (`map_clients`, `mapTeams.ts`, `ProjectMapClients`) |
| 4 | público | Versão aberta: **só pontos aproximados** onde há membros, sem detalhe (endpoint agregado na API) | **feito** (`GET /api/public/mapa` + `/mapa`) |

## 3. Decisões tomadas

- **Globo de pontos em canvas 2D, sem biblioteca 3D.** A matemática é pura e testada (`src/utils/globe.ts`);
  o canvas só desenha.
- **Um ponto = uma Pólis com pelo menos um membro.** Pólis vazia não aparece. O ponto representa **a cidade**
  da Pólis, **no ponto exato** (lat/lng da cidade) — não o centro do país.
- **Quem localiza:** o **Conselheiro**, que já é quem cria as Pólis e atribui as pessoas; a localização entra
  no mesmo fluxo de criação (hoje a criação só pede nome e país). O Tribuno não altera a localização.
- **Versão pública: apenas pontos** mostrando onde há membros, **sem localização exata** (pontos arredondados
  no servidor, ver §6-P1). Sem cartão, nomes, contagem ou conexões.
- **O que o pulso mostra: missão concluída** (sem nome da pessoa). Além dele, o mapa mostra **conexões entre
  Pólis** (§4) e **clientes por equipe** (§5).
- **Contagem agregada** de membros por Pólis (nunca baixar perfis para contar).
- **Estética:** tema escuro do site, âmbar para as Pólis, ciano para o globo; cada equipe tem a própria cor.
  Beleza é requisito, não luxo.
- **Acessibilidade:** o globo é imagem; a lista/cartão é o caminho por teclado, leitor de tela e celular.
  `prefers-reduced-motion` desliga giro automático e pulsação (e as conexões viram linha estática).
- **Honestidade dos números:** só mostrar o que é real; sem atividade, nada de simular.

## 4. Motor de efeitos (animações modulares e reutilizáveis)

Pedido: a animação de "conexão" ou "linha" deve ser **modularizada e componentizada**, para servir a outras
coisas depois. Por isso os efeitos não são desenhados "à mão" dentro do globo: são **dados** + um **motor**.

**Modelo** (ver `src/utils/mapFx.ts` quando existir):

```ts
type MapEffect =
  | { kind: 'pulse';      id; at: GeoPoint; startedAt; color? }                       // missão concluída
  | { kind: 'connection'; id; from: GeoPoint; to: GeoPoint; startedAt; endedAt?; color? } // desafio: ativa até endedAt
  | { kind: 'ignite';     id; at: GeoPoint; startedAt; color }                        // cliente novo da equipe
```

- **Ciclo de vida:** efeito *temporizado* (some sozinho após `durationMs`) ou *persistente* (`connection` fica
  ativa enquanto `endedAt` não existe; ao terminar, faz um fechamento curto e some).
- **Estilo é função pura** de `(efeito, agora)` → raio, opacidade, posição da luz ao longo do arco; testada em
  `src/utils/mapFx.ts`. O canvas só **aplica**.
- **Registro de desenhistas por `kind`:** adicionar um efeito novo = um tipo novo + uma função de estilo + um
  desenhista, sem mexer no laço principal. O mesmo motor pode desenhar efeitos em outras telas (ex.: ligar
  duas Pólis na página do ranking, ou membros num duelo).
- **Teto de efeitos simultâneos** (ex.: 24) e descarte do mais antigo — o mapa nunca pesa por excesso de eventos.
- **Fonte dos eventos:** um lugar só, `map_pulses` e `map_connections`, escritos **pelo servidor** (API) quando algo acontece
  (missão concluída, desafio aberto/encerrado, cliente registrado). Só cidade/ponto + tipo + cor da equipe;
  **nunca nome de pessoa ou de cliente**. O navegador só lê (membros).
- **Conexão de desafio:** liga a cidade da Pólis de um membro à cidade da Pólis do outro (só quando são Pólis
  diferentes); a luz percorre o arco em laço até o desafio ser finalizado.
- **Linha de reino (dourada):** cada Pólis liga **só às duas Pólis mais próximas** do mesmo reino (Colônia conta
  junto da Metrópole) — não é um clique completo, fica mais limpo com reinos grandes (`reinoEdges`, `globe.ts`).
  Sem reino, ou reino com uma única Pólis, fica sem linha. Cor âmbar/dourada, fixa (sem animação).
- **Transferência de Dracmas (lampejo):** espessura do traço e do rastro de luz crescem com `sizeTier` (1–4),
  uma **faixa** do valor transferido, não o valor exato — o valor de uma transferência específica é dado
  individual demais pro mapa (ver §7). A faixa é calculada no servidor (`transferSizeTier`,
  `TYTO.club-API/src/domain/mapEvents.ts`) e viaja no próprio documento `map_transfers`.
- **Commits e pull requests da org no GitHub** (`map_code_events`): o webhook da org (`push`, `pull_request`) chega
  na `TYTO.club-API` (`POST /api/webhooks/github`), que acha a Pólis do autor pelo `githubUrl` do perfil e grava
  **só** `polisId` + tipo (+ faixa de commits 1–4, ou `opened`/`merged` no PR) — nunca login, repositório, branch
  ou mensagem. Um efeito por Pólis por push. **Commit** = "tique" ciano curto (quadradinho + um anel fino, 1,8 s);
  **PR** = farol (feixe que sobe + losango girando, 5,2 s), violeta quando aberto e âmbar com losango duplo quando
  integrado. Commits são os de menor prioridade no teto de efeitos (rajada de pushes não apaga missão nem PR).
  Login reivindicado por dois perfis é ambíguo e não gera efeito. Outros sinais da org, cada um com forma
  própria (`drawSignals.ts`; geometria pura em `mapFx.ts`): **review aprovado** = selo verde com ✓ na Pólis
  do autor, e arco verde de quem revisou até quem escreveu quando são Pólis diferentes (`reviewLink`);
  **issue resolvida** = faíscas; **release** = anel grande e lento; **sequência de commits** (4+ pushes em 1 h,
  memória da API) = chama laranja; **CI quebrou** = tremor vermelho; **CI voltou a passar** = treme e assenta
  em verde. **Dracmas emitidos** (`map_emissions`, a API observa o Ledger) = moedas douradas subindo, mais
  moedas quanto maior a faixa do valor (nunca o valor). Configuração do webhook:
  `TYTO.club-API/docs/MAPA_EVENTOS_DE_CODIGO.md`.

## 5. Camada de equipes (clientes por cidade)

Pedido: ver **quais cidades cada equipe (empresa, startup…) tem clientes**, por cores; quando mais de uma equipe
está na mesma cidade, o ponto é **dividido/repartido entre as cores**; quando uma equipe ganha um cliente numa
cidade, o ponto **acende com a cor dela**.

- **Visão por equipe:** alternância "Pólis" ↔ "Clientes por equipe"; legenda com liga/desliga por equipe.
- **Ponto repartido:** funções puras `cityTeamBreakdown(clientes) → por cidade, equipes distintas` e
  `pieSegments(cores) → ângulos`; o ponto vira um pequeno gráfico de pizza (limite de segmentos, ex.: 6 e
  "+n"). Acessível: a legenda e a lista dizem o mesmo que as cores (não depender só de cor).
- **Cor da equipe:** determinística a partir do id da equipe (mesma equipe, mesma cor sempre), de uma paleta
  distinguível (inclusive para daltonismo), definida em um lugar só.
- **Efeito `ignite`:** cliente novo acende o ponto da cidade na cor da equipe (efeito do §4).
- **Dado que falta:** hoje o cliente do projeto (`clients`) não tem cidade. É preciso um campo de **cidade**
  (ponto exato) no cadastro do cliente — e **o líder decide se a cidade é divulgada** (§6-P2).

## 6. Decisões de privacidade e dados (resolvidas) e o que segue em aberto

**Resolvidas:**

| # | Decisão |
|---|---|
| P1 | **Versão pública = só pontos, sem localização exata.** Mostra onde a TYTO tem membros, nada mais: sem cartão, nome, contagem, conexão nem cidade exata. O servidor devolve pontos **arredondados** (grade de ~1°, ≈ 100 km) e **sem repetição**, de modo que um ponto nunca identifica uma cidade pequena nem uma pessoa. A localização exata da cidade é só do mapa de **membros**. |
| P2 | **Cidade de cliente:** divulgar exige **opt-in do líder do projeto, por cliente**; o padrão é **não divulgar**. |
| P4 | **Desafio entre membros:** o módulo de **Duelos** da `TYTO.club-API` emite o evento (aberto → aceito → encerrado); o mapa só lê `map_connections`. |
| P5 | **Conexões e pulsos mostram todas as Pólis** (não só as do país do membro), sempre sem nomes. |
| P7 | **A conexão não aparece na versão pública** (consequência de P1: público = só pontos). |

**Em aberto / a confirmar:**

| # | Pergunta | Antes de | Inclinação atual |
|---|---|---|---|
| P3 | Quem **registra a cidade do cliente**: o líder, na aba Clientes do projeto ("Clientes no Mapa das Pólis"); criar a entrada **é** o opt-in. Entrada separada em `map_clients` (equipe, cidade, ponto — **sem nome do cliente**), pois `project_stats` é legível por todos | fase 3 | **implementado**; a confirmar com o líder de projeto |
| P6 (resolvido) | **Fonte de cidades com coordenadas.** Lista embutida de cidades com 30 mil habitantes ou mais (GeoNames, CC BY 4.0), gerada por `scripts/gerar-cidades.mjs` e carregada sob demanda; o Conselheiro busca a cidade ao criar a Pólis (e "localiza" as antigas). Limitação: os nomes vêm em inglês quando o GeoNames os tem assim ("Lisbon"), e a Pólis tem nome próprio, que pode ser em português. Era a pergunta original: Foi dito que já existe uma lista no site. Verificado: existe a **lista de Pólis** (nome + país) no painel do Conselheiro e o formulário de criação (`AdminPanel`, `createPolis`), mas **não há lista de cidades com latitude/longitude** | fase 1 | confirmar o que é "a lista"; se for a de Pólis, falta o ponto exato da cidade — proposta: lista embutida de cidades (≥100 mil hab., Natural Earth/GeoNames, gerada por script versionado, sem serviço externo) para o Conselheiro escolher |

Até serem respondidas, **agentes não decidem por conta própria**: implementam o que está decidido, deixam o
resto atrás de uma função pura/constante fácil de trocar e perguntam.

## 7. Princípios de privacidade (valem desde já)

- Nada de **nome, foto, contato ou saldo** no mapa, em pulso, em conexão ou na camada de equipes.
- O mapa de membros nunca mostra o que o resto do site esconde.
- Dado novo para o mapa público passa por **endpoint agregado na API**, com as regras de omissão aplicadas **no
  servidor** (nunca só no navegador).
- Cidade de cliente só aparece com o **opt-in do líder**, por cliente (P2); padrão = não divulgar.
- Eventos (`map_pulses`, `map_connections`) não carregam identificação de pessoa nem de cliente.

## 8. Dados

| Dado | Fonte | Observação |
|---|---|---|
| Pólis (nome, país, Tribuno, **cidade e lat/lng**) | `polis/{id}` (`cityName`, `lat`, `lng`) | capturados na criação e validados nas regras do Firestore; Pólis antigas são localizadas pelo Conselheiro no painel |
| Cartão da Pólis | `usePolisCard`: Tribuno (`users`), missões locais (`polis_missions`), eventos (`community_events`) | `projects`: o território do projeto é derivado do líder (nada guardado). Ao selecionar a Pólis, lê `project_stats` uma vez, acha os líderes dela (consulta por blocos de 30 ids) e conta — `projectLeaders`/`countProjectsOfPolis` em `polisCard.ts`. Se o projeto crescer muito, vale um contador agregado na API |
| Membros por Pólis | contagem agregada de `users.polisId` | `usePolisPresence` |
| Posição | `lat`/`lng` da Pólis (exata). Sem elas, hoje: centro do país + deslocamento — **provisório** | remover o provisório quando todas tiverem cidade |
| Continentes | `src/data/landMask.ts` (Natural Earth) | gerado por `scripts/gerar-mascara-terrestre.mjs` |
| Eventos de efeito | `map_pulses` + `map_connections` + `map_transfers` + `map_code_events` + `map_emissions` | escrito pelo servidor; ver §4 |
| Clientes por equipe/cidade | `project.clients` + **cidade** (a criar) + consentimento | ver §5 e P2/P3 |
| Cor da equipe | função pura do id da equipe | um único lugar |
