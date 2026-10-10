# Mapa das Pólis — conceito, decisões e roteiro

> Documento de produto do `/mapa-polis`. Quem for mexer no mapa (pessoa ou agente) lê isto primeiro:
> `.claude/rules/mapa-das-polis.md` resume as regras e `.claude/skills/evoluir-mapa/` diz *como* fazer.

## 1. Para que serve

O mapa existe por duas razões que andam juntas:

1. **Credibilidade e orgulho (para quem já é membro).** Ver o alcance da TYTO — Pólis em vários países, gente
   de verdade em cada ponto — dá a sensação de fazer parte de algo grande. Precisa **impressionar**: estética
   cuidada, rede que parece viva.
2. **Utilidade (para o membro agir).** O mapa não é só enfeite: é a porta de entrada para as Pólis e para o que
   acontece nelas (missões, eventos, projetos, Tribuno).

Depois, a mesma base serve a **recrutamento** (quem está de fora vê "tem TYTO perto de mim" e o próximo passo
é claro) e a **credibilidade pública** (versão aberta, só com números agregados).

## 2. Fases

| Fase | Quem vê | O que entrega | Estado |
|---|---|---|---|
| 0 | membros | Globo de pontos; cada ponto é uma Pólis com ao menos um membro; lista acessível ao lado | **feito** (branch `claude/mapa-polis`) |
| 1 | membros | **Cartão da Pólis** (membros, Tribuno, projetos, missões e eventos locais, "entrar / falar com o Tribuno") | a fazer |
| 2 | membros | **Pulsos de atividade** (membro novo, missão concluída, projeto com cliente) — a rede parece viva | a fazer |
| 3 | membros | Camadas ligáveis (missões abertas por região, eventos) | a fazer |
| 4 | público | Versão aberta, **só agregados**, para recrutamento e credibilidade | a fazer; ver §4 |

Ordem recomendada: 1 → 2 → 3 → 4. A 1 dá utilidade real, a 2 dá o efeito de impressionar; as duas juntas são o
pedido.

## 3. Decisões já tomadas

- **Globo de pontos em canvas 2D, sem biblioteca 3D.** Leve, sem mexer na política de segurança do navegador.
  A matemática é pura e testada (`src/utils/globe.ts`); o canvas só desenha.
- **Um ponto = uma Pólis com pelo menos um membro.** Pólis vazia não aparece.
- **Contagem agregada** de membros por Pólis (nunca baixar perfis para contar).
- **Estética:** tema escuro do site, âmbar para as Pólis, ciano para o globo. Beleza é requisito, não luxo.
- **Acessibilidade:** o globo é imagem; a lista ao lado é o caminho por teclado, leitor de tela e celular.
  `prefers-reduced-motion` desliga giro automático e pulsação.
- **Honestidade dos números:** só mostrar o que é real. Com poucas Pólis, dizer "em expansão" em vez de inflar.

## 4. Em aberto — precisa de decisão antes da fase indicada

| # | Pergunta | Antes de | Inclinação atual |
|---|---|---|---|
| A | **Quem define a localização** de uma Pólis (cidade/coordenadas): o Conselheiro ao criar, o Tribuno depois? | fase 1 | Conselheiro ao criar (já é quem cria a Pólis); Tribuno corrige |
| B | **Cidade exata ou centro do país?** O cartão "perto de mim" pede cidade; a versão pública talvez só região | fase 1 / 4 | cidade para membros, arredondada para região no público |
| C | **O ponto representa a cidade ou o território** que a Pólis cobre? | fase 1 | cidade-sede |
| D | **Privacidade na versão pública:** limite mínimo de membros para uma Pólis aparecer; nunca nomes | fase 4 | só agregados por país/região; esconder Pólis com menos de 3 membros |
| E | **O que o pulso revela** sem expor pessoas (ex.: "novo membro em Lisboa", sem nome) | fase 2 | sem nome nem horário exato |
| F | Mapa plano alternativo ao globo? | depois | talvez, como alternância |

Até as perguntas A–E serem respondidas, **agentes não decidem por conta própria**: implementam o que está
decidido, deixam o resto atrás de uma função pura/constante fácil de trocar e perguntam.

## 5. Princípios de privacidade (valem desde já)

- Um ponto com 1–2 membros em cidade pequena é quase um endereço. **Nada de nome, foto ou contato no mapa
  público**, e nenhum dado individual em pulso.
- O mapa de membros pode mostrar mais, mas **nunca o que o resto do site já esconde** (ex.: e-mail, saldo).
- Dado novo para o mapa público passa por um **endpoint agregado** na API (`TYTO.club-API`), com o limite
  mínimo (D) aplicado no servidor — nunca filtrado só no navegador.

## 6. Dados

| Dado | Fonte hoje | Observação |
|---|---|---|
| Pólis (nome, país, Tribuno) | `polis/{id}` no Firestore | `lat`/`lng` opcionais já existem no tipo |
| Membros por Pólis | contagem agregada de `users.polisId` | `usePolisPresence` |
| Posição | `lat`/`lng` da Pólis; senão centro do país + deslocamento estável (`COUNTRY_CENTROIDS`) | só BR, US, PT, ES, MA, IE, UK; outro país não aparece até ganhar coordenadas |
| Continentes | `src/data/landMask.ts` (Natural Earth, domínio público) | gerado por `scripts/gerar-mascara-terrestre.mjs`; não editar à mão |
| Missões por região | `missions.targetCountries` | para a fase 3 |
| Atividade (pulsos) | a definir (fila de eventos públicos agregados) | fase 2; ver E |
