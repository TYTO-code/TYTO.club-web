---
description: Mapa das Pólis (/mapa-polis) — conceito, invariantes e o que não decidir sozinho
paths:
  - "src/components/map/**"
  - "src/pages/MapaPolis.tsx"
  - "src/hooks/usePolisPresence.ts"
  - "src/utils/globe*.ts"
  - "src/data/landMask.ts"
  - "src/data/cities.ts"
  - "src/utils/cities*.ts"
  - "src/utils/polisCard*.ts"
  - "src/components/council/Polis*.tsx"
  - "scripts/gerar-cidades.mjs"
  - "scripts/gerar-mascara-terrestre.mjs"
  - "docs/MAPA_DAS_POLIS.md"
---

Você está mexendo no **Mapa das Pólis**. Leia `docs/MAPA_DAS_POLIS.md` (conceito, fases, decisões e o que
está em aberto) e use a skill `evoluir-mapa` para o passo a passo.

**O conceito em uma linha:** um globo bonito que faz o membro sentir o alcance da TYTO **e** serve de porta de
entrada para as Pólis — depois, base de recrutamento e credibilidade pública.

Invariantes:

- **Beleza é requisito.** Mudança que deixa o globo feio, pesado ou travado não está pronta. Confira com a
  skill `verificar-visual` em desktop e celular, olhando o screenshot.
- **Sem biblioteca 3D.** O globo é canvas 2D. Dependência nova só com motivo forte e conferindo a CSP em
  `security/headers.ts`.
- **Matemática pura fora do canvas.** Projeção, posição, arcos, agrupamento e qualquer regra nova vão em
  `src/utils/` com teste ao lado; `PolisGlobe.tsx` só desenha. Nada de regra de negócio dentro do laço de desenho.
- **Estado de animação fora do React** (refs). O laço de `requestAnimationFrame` nunca chama `setState` por quadro.
- **Acessibilidade:** o canvas é `role="img"`; tudo que o globo mostra também precisa estar na lista/cartão
  navegável por teclado. Respeite `prefers-reduced-motion` (sem giro automático nem pulsação).
- **Números reais.** Nunca inventar contagem, país, atividade ou "ao vivo". Sem dado, não aparece.
- **Privacidade:** nenhum dado individual (nome, foto, contato, saldo) no mapa público nem em pulso. Contagem
  vem agregada (`usePolisPresence`), nunca baixando perfis. A versão pública só com agregados e limite mínimo,
  aplicado **no servidor** (endpoint agregado na API), não no navegador. Ver §5 do documento.
- **`src/data/landMask.ts`, `src/data/cities.ts` e `src/data/worldCities.ts` são gerados** (o último por `scripts/gerar-cidades-mundo.mjs`, junto com a cópia do app). Não edite; refaça com
  `scripts/gerar-mascara-terrestre.mjs` / `scripts/gerar-cidades.mjs`. Ao incluir um país em `COUNTRY_OPTIONS`,
  inclua-o em `gerar-cidades.mjs` (o teste `cities.test.ts` falha se faltar). Crédito GeoNames (CC BY 4.0) fica
  visível no seletor de cidade.
- **Não decida sozinho** o que está em aberto (§4 do documento: localização, cidade × país, privacidade
  pública, o que o pulso revela). Implemente o decidido, deixe o resto atrás de uma função/constante trocável
  e pergunte.
- **Localização exata.** A Pólis é a **cidade**, no ponto exato (`lat`/`lng`); quem define é o Conselheiro ao
  criá-la. O centro do país é provisório e deve sumir quando todas tiverem cidade.
- **Conexões e pulsos mostram todas as Pólis** (P5), sem nomes. O evento de desafio é emitido pelo serviço de
  Duelos; o mapa só lê `map_connections` (P4).
- **Efeitos são dados + motor** (`docs/MAPA_DAS_POLIS.md` §4): `pulse`, `connection`, `ignite`… Estilo é função
  pura de `(efeito, agora)` em `src/utils/mapFx.ts` (testada); o canvas só aplica. Efeito novo = tipo + estilo +
  desenhista, **sem mexer no laço principal**. Teto de efeitos simultâneos. A `connection` fica ativa até o fim
  do evento; com `prefers-reduced-motion` vira linha estática. O motor deve poder ser usado fora do mapa.
- **Eventos vêm de um lugar só** (`map_pulses`, `map_connections`, `map_transfers`, `map_code_events` e `map_emissions`, escritos pelo servidor; `firestore.rules` bloqueia escrita do cliente) e **nunca** com nome de pessoa ou de
  cliente.
- **Camada de equipes** (§5): ponto repartido por cores via funções puras (`cityTeamBreakdown`, `pieSegments`);
  cor da equipe é função do id, num lugar só; nunca só cor (legenda/lista dizem o mesmo). **Cidade de cliente só
  com opt-in do líder, por cliente** (P2) — padrão é não divulgar. Vive em `map_clients` (sem nome de cliente), nunca em `project_stats.clients`, que qualquer autenticado lê.
- **Versão pública = só pontos, sem localização exata** (sem cartão, nome, contagem, conexão). O servidor
  devolve pontos **arredondados (~1°) e sem repetição**; o arredondamento é feito **no servidor**, nunca no
  navegador. A localização exata da cidade é só do mapa de membros.
- Pólis sem posição conhecida não é plotada (aparece na lista como "sem localização"); nunca chutar coordenada.
