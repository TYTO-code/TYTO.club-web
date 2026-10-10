---
name: evoluir-mapa
description: Como evoluir o Mapa das Pólis (/mapa-polis) — cartão da Pólis, pulsos de atividade, camadas de dados e versão pública — seguindo o conceito (credibilidade + utilidade, estética impressionante) e as regras de privacidade. Use ao adicionar qualquer funcionalidade ao mapa.
author: Dayvid Santana
created: 2026-10-10
---

# Evoluir o Mapa das Pólis

**Antes de tudo:** leia `docs/MAPA_DAS_POLIS.md` (conceito, fases, decisões, o que está em aberto) e
`.claude/rules/mapa-das-polis.md`. Se o que você vai fazer depende de uma pergunta em aberto (§4 do
documento), **pare e pergunte**.

## Ordem de trabalho (sempre)

1. **Encaixe no conceito.** A mudança dá *utilidade* (o membro age) ou *impressão* (alcance, rede viva)? Em
   qual fase do documento ela cai? Se for para o público, vale também a §5 (privacidade).
2. **Dado primeiro.** De onde vem o número? Real e agregado? Se precisa de coleção nova, regra do Firestore ou
   endpoint, desenhe isso antes da tela (e, para dado público, no servidor — `TYTO.club-API`).
3. **Função pura + teste** em `src/utils/` (agrupar, posicionar, escolher pulso, aplicar limite mínimo…).
4. **Componente.** `PolisGlobe.tsx` só desenha; estado de animação em refs; React só para seleção/painel.
5. **Verificar de verdade** com a skill `verificar-visual` (script de seed abaixo), em desktop **e** celular,
   olhando o screenshot: bonito, legível, sem cortar, sem rolagem horizontal.
6. **Atualizar o documento** (`docs/MAPA_DAS_POLIS.md`: fase, decisões, dados) e rodar o revisor
   `mapa-reviewer`.

## Receitas

### Cartão da Pólis (fase 1)
- O clique já seleciona (`selectedId`). Troque o selo flutuante por um **cartão** (painel lateral no desktop,
  folha inferior no celular) com: nome, país/cidade, membros, Tribuno (nome só se o resto do site já o expõe),
  projetos e missões locais (contagens reais), próximos eventos.
- Ações: "Falar com o Tribuno" e "Entrar nesta Pólis" levam a fluxos que **já existem** — não crie fluxo novo
  de filiação aqui; se faltar, pergunte.
- Dados vêm de hooks pequenos por Pólis (`usePolisCard(polisId)`), com contagens agregadas; nada de baixar
  perfis. Carregue sob demanda ao selecionar.

### Motor de efeitos (fase 2) — comece por aqui
- Crie `src/utils/mapFx.ts`: tipo `MapEffect` (`pulse` | `connection` | `ignite`), `effectStyle(efeito, agora)`
  puro (raio, opacidade, posição da luz no arco, fase de fechamento) e `isExpired(efeito, agora)`. **Teste** o
  ciclo de vida: temporizado some após `durationMs`; `connection` sem `endedAt` nunca expira; com `endedAt`
  faz o fechamento e expira; teto de simultâneos descarta o mais antigo.
- Em `src/components/map/fx/`, um **registro de desenhistas por `kind`** (`drawPulse`, `drawConnection`,
  `drawIgnite`). O laço do `PolisGlobe` só percorre os efeitos ativos e chama o desenhista do `kind`. Adicionar
  efeito = tipo + estilo + desenhista; **não** mexa no laço.
- Mantenha o motor **independente do globo** (recebe `project(lat,lng)` e um contexto 2D), para reutilizar em
  outras telas.
- `connection`: arco com luz percorrendo em laço (reuse `arcPoints`), cor vinda do efeito; `prefers-reduced-motion`
  → linha estática.
- Fonte: leitura de `map_pulses` e `map_connections` (`useMapEffects`; só autenticados). Quem **escreve** é o servidor (API/serviço de Duelos), com cidade
  + tipo + cor, **sem nomes**. Decidido: o serviço de **Duelos emite** o evento do desafio e o mapa só lê (P4);
  efeitos de **todas** as Pólis (P5).

### Missão concluída e conexão de desafio (fase 2)
- Missão concluída → `pulse` na cidade da Pólis do membro (sem nome). Desafio → `connection` entre as cidades
  das duas Pólis (só se forem diferentes), ativa até o desafio ser encerrado. Teste a regra de "quando abre /
  quando fecha" como função pura.

### Camada de equipes (fase 3)
- Funções puras e testadas: `teamColor(teamId)` (determinística, paleta distinguível, um lugar só),
  `cityTeamBreakdown(clientes)` → por cidade, equipes distintas, `pieSegments(cores)` → ângulos (limite de
  segmentos, "+n").
- Desenhe o ponto como pizza (segmentos nas cores das equipes); alternância "Pólis" ↔ "Clientes por equipe" e
  legenda com liga/desliga **acessível** (botão `aria-pressed`, lista textual equivalente — não só cor).
- `ignite`: cliente novo acende o ponto na cor da equipe.
- **Pré-requisitos:** cidade no cadastro do cliente (P3, a confirmar) e **opt-in do líder por cliente** (P2;
  padrão = não divulgar). Sem opt-in, a cidade não entra na camada.

### Pulsos de atividade — resumo (fase 2)
- Um pulso é `{ lat, lng, tipo, em }` **sem nome nem horário exato** (§5). Quem emite o pulso é um evento
  público agregado vindo de um lugar só (decisão E antes de começar).
- Função pura `pulseStyle(tipo, idade)` → raio/opacidade (testada); o laço de desenho só aplica. Pulso expira
  sozinho; limite máximo simultâneo (ex.: 24) para não pesar.
- Sem atividade real, **não simule**. Sem pulsos, o mapa continua bonito com a pulsação base dos pontos.

### Camada de dados (fase 3)
- Camada = função pura `layerPoints(dados) → pontos` + legenda + liga/desliga acessível (botão com
  `aria-pressed`). Ex.: missões por região a partir de `targetCountries`.
- Cor por camada vinda do tema (violeta/ciano/esmeralda/rosa); âmbar fica das Pólis.

### Localização exata da Pólis (fase 1 — decidido)
- A Pólis é a **cidade**, no ponto exato. O **Conselheiro** informa a cidade ao criar a Pólis (o formulário em
  `AdminPanel`/`createPolis` ganha o campo; hoje só pede nome e país).
- Fonte de cidades com coordenadas (**P6, a confirmar**): hoje o site tem a lista de **Pólis** (nome + país), não
  de cidades com `lat`/`lng`. Proposta: lista embutida gerada por script versionado (como a máscara de terra),
  sem serviço externo; busca por nome devolvendo `lat`/`lng`. **Não** chute cidade a partir do nome da Pólis.
- Pólis antigas sem coordenadas: o Conselheiro completa; até lá, o centro do país é provisório e a lista as
  marca "sem localização exata". Migração dos documentos existentes é tarefa à parte.

### Versão pública (fase 4) — só pontos
- Decidido: **apenas pontos onde há membros, sem localização exata** (P1): o endpoint arredonda para uma grade
  de ~1° e remove repetidos; função pura `coarsePoints(polis)` testada (dois pontos na mesma célula viram um;
  nada de contagem; coordenada nunca sai exata). Rota pública sem login, **sem usar `users`/`polis` direto**: consome um endpoint agregado da API
  (`GET /api/public/mapa`) que já devolve só país/região, contagem e Pólis acima do limite mínimo (D).
- Teste do limite mínimo no servidor (função pura) — é a defesa de privacidade, não o filtro do navegador.
- Sem dado individual, sem horário exato, sem nomes. Revisar com `mapa-reviewer` e `security-review`.

## Verificação visual do mapa

```bash
bash .claude/skills/verificar-visual/scripts/iniciar.sh
node .claude/skills/evoluir-mapa/scripts/semear-polis.cjs          # 10 Pólis, 23 membros, 7 países
NODE_PATH=<onde está playwright-core> node .claude/skills/verificar-visual/scripts/capturar.cjs /mapa-polis --out DIR
bash .claude/skills/verificar-visual/scripts/parar.sh
```

O `capturar.cjs` entra com o usuário de teste e fotografa desktop e celular. Para clicar numa Pólis (a lista
ao lado é o jeito fácil: `aside li button`), escreva um script curto ao lado reaproveitando o login dele.

## Armadilhas já vistas

- O laço de desenho não pode depender de estado do React: use refs e atualize-os num `useEffect`.
- `pkill -f` pode matar o próprio shell; use os PID files do `iniciar.sh`/`parar.sh`.
- `geoContains` em malha de 50 m é lento (minutos); o gerador usa 110 m de propósito.
- Coordenada aproximada é aviso na tela ("perto do centro do país"), não segredo.
