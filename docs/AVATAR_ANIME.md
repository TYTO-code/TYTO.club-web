# Avatar no estilo anime

O avatar do membro (corpo inteiro, de frente) pode ser desenhado de dois jeitos com as mesmas escolhas
guardadas na `TYTO.club-API` (`/api/avatar`): o SVG gerado por `scripts/gerar-avatares.mjs` (padrão) ou
camadas pintadas em estilo anime. Trocar de estilo não muda a API nem o que o membro salvou.

## De onde vêm as peças

As peças são geradas por IA a partir de uma **personagem base**, editando a mesma imagem uma peça por vez
(o kit com os prompts está no doc "Avatar anime da TYTO: kit para gerar as peças com IA"; guia de pose
em `/mnt/project-files/avatares/anime/`). Regras que o recorte depende:

- Fundo verde liso `#00FF00`, quadro 1:2, mesma pose e enquadramento em todas as imagens.
- A base veste regata e bermuda **azul-marinho escuro** e cabelo escuro bem curto; as peças novas vêm em
  **cinza claro** (o site tinge). Se a peça nova tiver a mesma cor da base, a diferença não aparece e o
  recorte fica com buraco.
- Nome do arquivo = encaixe + id: `base.png`, `hair_curly.png`, `top_hoodie.png`, `bottom_jeans.png`,
  `shoes_boots.png`, `cape_imperial.png`, `beard_full.png`, `acc_laurel.png`, `skin_05.png`.

## Recortar

```bash
python3 scripts/avatar-anime/recortar.py <pasta-com-as-imagens>   # Pillow + numpy
python3 -m unittest discover -s scripts/avatar-anime                # testes do recorte
```

O script alinha cada imagem com a base (correlação de fase nas pernas), tira o verde, guarda só o que
mudou e grava WebP transparente em `public/avatar/anime/v1/<encaixe>/<id>.webp` com um
`manifest.json`. Copie as `layers` desse manifesto para `src/data/avatarAnimeManifest.json`; o site só
troca para a pintura quando esse arquivo tem `"enabled": true` e uma camada `body`.

## No site

`src/utils/avatarAnime.ts` (puro, testado) monta as camadas a partir do manifesto; `AvatarImage` empilha
`<image>` e tinge as peças `tinted` com um filtro de multiplicação (`--avatar-hair`, `--avatar-top`,
`--avatar-bottom`). O editor só oferece as peças que têm pintura. `AvatarScene` é o cenário (Fórum da
TYTO: Coliseu, arco, estandartes da coruja, pétalas e nave em CSS, parados com `prefers-reduced-motion`),
usado no editor e no detalhe do membro.

Item novo: entra no catálogo da API (`src/domain/avatar.ts`, com a patente), no kit e no manifesto.
