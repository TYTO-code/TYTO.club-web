---
description: Modais, overlays e estilo visual do site — o que não quebra a rolagem nem o tema
paths:
  - "src/components/**/*.tsx"
  - "src/pages/**/*.tsx"
  - "src/styles/**"
---

- Todo modal é um overlay `fixed inset-0`; o resto (rolagem interna, trava da página, som) vem de
  `base.scss`, `ModalScrollLock` e `SoundProvider`. Não reimplemente. Fundo decorativo fixo precisa de
  `pointer-events-none`, senão conta como modal e trava a página.
- Tema escuro "cyberpunk": fundos quase pretos, cartões `bg-white/[0.03] border-white/10`, acentos
  violeta/ciano/esmeralda/rosa, rótulos em caixa-alta espaçada, títulos `font-black`.
- UI em português primeiro; texto novo vai em `src/config/locales.ts` (pt e en), não solto no JSX.
- Página de painel com muitas áreas (Conselheiro, Tribuno, Rex/Dominatium) usa `PanelSections`: seções
  acessadas por botões, não uma rolagem infinita.
- Valor de métrica nunca é inventado na interface (nada de "96%" fixo): vem do dado ou não aparece.
- Terminou uma tela? Rode a skill `verificar-visual` em desktop e celular antes de dar por pronta.
- Dracmas: nunca `toLocaleString(...) + ' Ð'` solto. Texto usa `formatDracmas` (`utils/dracmas.ts`), valor em
  tela usa `DracmaAmount`, e todo campo de valor usa `AmountField` (Ð, milhar, "Máx", aviso de saldo/limite).
  Extrato e rótulos de transação vêm de `describeTransaction` — tipo novo de transação entra lá.
- Painel que cobre a tela mas não é `fixed inset-0` (ex.: menu mobile do `Navbars`, que é `absolute` dentro da barra)
  trava a página com o atributo `data-scroll-lock` — a mesma trava dos modais (`useModalScrollLock.tsx`). Não
  escreva `document.body.style.overflow` à mão: duas travas se atropelam. Altura de painel de tela cheia usa `dvh`
  (nunca só `vh`, que no celular passa da área visível) — ver `.mobile-menu-panel` em `base.scss`.
