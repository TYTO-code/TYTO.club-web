---
description: Mapa das Pólis (/mapa-polis) — conceito, invariantes e o que não decidir sozinho
paths:
  - "src/components/map/**"
  - "src/pages/MapaPolis.tsx"
  - "src/hooks/usePolisPresence.ts"
  - "src/utils/globe*.ts"
  - "src/data/landMask.ts"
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
- **`src/data/landMask.ts` é gerado.** Não edite; refaça com `scripts/gerar-mascara-terrestre.mjs`.
- **Não decida sozinho** o que está em aberto (§4 do documento: localização, cidade × país, privacidade
  pública, o que o pulso revela). Implemente o decidido, deixe o resto atrás de uma função/constante trocável
  e pergunte.
- Pólis sem posição conhecida não é plotada (aparece na lista como "sem localização"); nunca chutar coordenada.
