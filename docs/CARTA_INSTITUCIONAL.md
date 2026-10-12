# Carta Institucional e Política da TYTO.club

> **Versão 1.0** — proposta para ratificação. Emenda exige maioria de **2/3** do peso votante do
> Dominatium (Art. II). Este documento é a fonte de verdade textual da carta; a versão visual
> publicada como artifact deve ser mantida em sincronia com este arquivo.

## Preâmbulo

Esta Carta organiza a TYTO.club como uma comunidade territorial, e não apenas como um placar de
XP. Ela existe para que um título — Conselheiro, Tribuno, Dux Vecturium — seja uma função com
poder de fato, sujeita a eleição, prestação de contas e limite, e não um emblema cosmético anexado
a um nome.

Seis princípios orientam cada artigo abaixo:

- **Autonomia territorial** — nenhum nível decide pelo outro sem competência para isso.
- **Representação** — quem governa foi escolhido por algum processo verificável.
- **Meritocracia** — cargos político-institucionais exigem uma posição mínima na hierarquia de XP.
- **Descentralização** — o poder padrão é local; o poder global é a exceção justificada.
- **Prestação de contas** — toda decisão relevante é registrada e pode ser contestada.
- **Equilíbrio de poderes** — nenhum cargo nomeia, remove, julga e executa ao mesmo tempo sobre o
  mesmo assunto.

---

## Artigo I — Estrutura Territorial

A comunidade organiza-se em três níveis: **TYTO Global** (a comunidade como um todo, sob o
Dominatium), **Reino** (sob um Conselho Régio) e **Polis** (um centro populacional — não
necessariamente uma única cidade, ver `docs/POLIS.md` —, sob um Tribuno). Todo membro pertence a
exatamente um reino e, quando aplicável, a exatamente uma Polis.

**Nenhum reino, Conselho ou Polis pode se separar unilateralmente da comunidade global.** A
filiação à TYTO Global é permanente para as unidades territoriais que a compõem; o que pode
mudar, por voto, é quem ocupa cada cargo dentro delas — nunca a subordinação da unidade à Carta.

```
TYTO GLOBAL (Dominatium)
 ├── Reino A (Conselho Régio)  ──── elege Rex (voto ponderado, Art. II) ──▶ Dominatium
 │     ├── Polis A1 (Tribuno)   ◀── elege / remove Tribuno (Art. V) ── Conselho de A
 │     └── Polis A2 (Tribuno)   ◀── elege / remove Tribuno (Art. V) ── Conselho de A
 └── Reino B (Conselho Régio)  ──── elege Rex (voto ponderado, Art. II) ──▶ Dominatium
       ├── Polis B1 (Tribuno)   ◀── elege / remove Tribuno (Art. V) ── Conselho de B
       └── Polis B2 (Tribuno)   ◀── elege / remove Tribuno (Art. V) ── Conselho de B
```

Representação sobe (Reino → Global); autoridade eleitoral desce (Reino → Polis). Nenhuma seta pula
um nível.

### Colônias e Metrópoles

> Definição completa, origem, administração, transição para independência e limites em
> `docs/COLONIAS_E_METROPOLES.md`. O resumo abaixo é normativo, mas aquele documento é a referência
> detalhada.

**§1º.** Um reino com menos de 10 membros ativos é uma **Colônia**. Não tem Conselho Régio
próprio — é administrada pelo Conselho Régio do reino que a originou, sua **Metrópole**, que
exerce sobre ela os mesmos poderes do Art. III, inclusive sobre as Polis da Colônia.

**§2º.** Ao atingir 10 membros ativos, abre-se, no Conselho da Metrópole, uma votação sobre
conceder independência à Colônia — maioria simples decide. O resultado — conceder ou negar — é
uma decisão preliminar, sujeita a ratificação popular dos membros ativos da própria Colônia
(`docs/COLONIAS_E_METROPOLES.md` Art. 4º–5º). O Rex da própria Metrópole se abstém dessa
votação, por ser parte diretamente interessada (Art. II, "Conflito de interesse").

**§3º.** A votação popular da Colônia decide o mérito da independência em última instância: mais
de 65% de discordância inverte a decisão do Conselho; caso contrário, ela prevalece
(`docs/COLONIAS_E_METROPOLES.md` Art. 5º). O Dominatium não julga o mérito desse resultado — só a
integridade do processo (fraude, coação, ou irregularidade na condução de qualquer uma das duas
votações), mediante contestação de qualquer membro da Colônia (`docs/COLONIAS_E_METROPOLES.md`
Art. 6º §4º).

**§4º.** Confirmada a independência — pela decisão do Conselho não revertida, ou pela reversão
popular do §3º —, a Colônia passa a ser um reino pleno: elege seu próprio Conselho Régio pela
primeira vez, sob as regras normais do Art. III/IV, proporcional ao número de membros já atingido.

**§5º.** Uma vez independente, um reino permanece independente — a independência não é revertida se
a população cair novamente abaixo de 10 membros; o reino continua operando sob a regra geral de
assentos mínimos do Art. III (`⌈membros÷10⌉`, mínimo 1).

---

## Artigo II — Dominatium

O Dominatium estabelece regras globais, define e altera estruturas institucionais (inclusive esta
Carta), resolve conflitos entre reinos, supervisiona questões que ultrapassem a autoridade de um
Conselho, delibera sobre casos excepcionais, fixa as políticas globais de XP, Dracmas e cargos, e
julga recursos contra decisões régias quando a questão for de competência global.

### Representação e peso de voto

Cada Conselho Régio nomeia **um Rex** — obrigatoriamente um de seus próprios
Conselheiros em exercício — para atuar em seu nome no Dominatium. O Rex vota conforme
mandato do seu Conselho, não por opinião pessoal.

O voto de cada Rex não tem peso igual: é proporcional à população do reino, mas **não
linearmente** — do contrário, o reino mais populoso teria poder absoluto por padrão. Usa-se a raiz
quadrada do número de membros, o método clássico para equilibrar representação populacional sem
entregar poder proporcional bruto ao maior território.

**Fórmula de peso de voto:**

```
peso(reino) = √(membros_ativos_do_reino + membros_ativos_de_suas_colônias)      · mínimo = 1
```

Uma Colônia (`docs/COLONIAS_E_METROPOLES.md`) não vota nem tem peso próprio — não tem Conselho, não
elege Rex —, mas seus membros contam para o peso da própria Metrópole. A Metrópole
administra a Colônia e a representa no Dominatium; excluir os membros da Colônia do cálculo seria
representação sem peso correspondente.

**Trava anti-concentração:** nenhum reino pode deter, sozinho, 49% ou mais do total de peso do
Dominatium. Se o valor bruto ultrapassar esse teto, o peso do reino é reduzido a 49% do total, e a
diferença é redistribuída proporcionalmente entre os pesos brutos dos demais reinos. Isto impede
que o crescimento de uma única comunidade régia conceda, sozinho, poder de maioria absoluta.

> **Exemplo:** Reino A com 400 membros → peso bruto √400 = 20. Reino B com 25 membros → peso bruto
> √25 = 5. Reino C com 9 membros → peso bruto √9 = 3. Total = 28. Reino A controla 20/28 ≈ 71% bruto
> — acima do teto de 49% — logo seu peso é reduzido a 49% do total (13,72), e o excedente (6,28) é
> somado, proporcionalmente, aos pesos de B e C.

### Mandato de Voto

Antes de cada votação do Dominatium sobre política global, emenda constitucional, ou disputa entre
reinos — as hipóteses em que o Rex vota **conforme mandato do Conselho, não por opinião pessoal**
—, o próprio Conselho delibera e instrui o Rex por maioria simples dos Conselheiros em exercício,
sob o mesmo quórum e regras de abstenção do Art. IV. Diferente da aprovação de Mint Régio
(`docs/ADMINISTRACAO_REINO.md` Art. 1º §2º-§3º), em que o Rex já exerce julgamento próprio como
checagem sobre o Conselho, aqui ele não decide sozinho a posição do reino — só a executa.

Se o Conselho não deliberar a tempo da votação do Dominatium abrir e fechar, o Rex vota
**abstenção** — nunca por opinião própria —, mesmo princípio de que a ausência de decisão preserva
o status quo já usado em toda esta Carta. Um voto lançado sem instrução do Conselho, fora dessa
abstenção padrão, é sujeito a contestação do próprio Conselho perante o Dominatium, pelo mesmo
mecanismo de "Avocação e julgamento de casos" abaixo.

### Quórum e maiorias

| Regra | Definição |
|---|---|
| Quórum | Metade mais um dos Rex assentos (por cabeça, não por peso) deve participar. |
| Decisão ordinária | Maioria simples do **peso** votante (política global, missões, disputas). |
| Decisão constitucional | Maioria qualificada de **2/3 do peso** votante (alterar a Carta ou a estrutura institucional). |
| Empate | A moção fracassa e o status quo prevalece. |

### Eleição do Rex

O Conselho elege seu Rex da mesma forma que elegeria um Conselheiro para uma cadeira
nova (Art. IV, "Quando o reino cresce"): candidatura entre os próprios Conselheiros em exercício,
cédula secreta, vence quem tiver mais votos, empate resolvido por sorteio público. Não é uma
concessão administrativa — é uma eleição interna de verdade.

### Duração do mandato

O mandato do Rex dura 1 ano, cumprido integralmente — o Conselho não pode removê-lo
antes do fim do mandato por decisão própria. Ao final do ano, uma nova eleição é **obrigatória**:
diferente do mandato do Tribuno (Art. V), não há renovação automática — o reino sempre reelege ou
troca de Rex ativamente, nunca por inércia.

**Exceções:** o Rex perde o cargo automaticamente se deixar de ser Conselheiro (a
condição de Conselheiro em exercício é pré-requisito do cargo, Art. III), ou por renúncia. Em
qualquer um dos dois casos, o Conselho elege um substituto pelo mesmo processo de eleição, para
completar o restante do mandato anual — a cadeira nunca fica vaga.

### Renúncia

O Rex pode renunciar ao cargo a qualquer momento, mediante comunicação formal ao próprio
Conselho, com efeito imediato. Efeito de vacância e reposição: ver "Duração do mandato" acima.

### Prestação de contas

O Rex presta contas ao **próprio Conselho Régio que representa** — não ao Dominatium
como um todo — a cada seis meses, mesma cadência do Tribuno e do Conselho: como votou em nome do
reino, em que matérias, e por quê. O relatório é público a qualquer membro do reino.

### Registro de mandato

Todo mandato de Rex é registrado desde a posse até o fim — eleição, motivo de
encerramento, relatórios entregues e reeleições —, nos termos de `docs/REGISTRO_REX.md`,
espelhando o mesmo tratamento já dado ao mandato de Conselheiro e de Tribuno.

### Conflito de interesse

O Rex se abstém de qualquer voto ou decisão do Dominatium em que o próprio reino seja
parte diretamente interessada — mesmo princípio de impedimento do Art. IV, aplicado aqui à escala
global. Em disputa econômica, por exemplo, o reino-alvo e quem a abriu não votam
(`docs/DOMINATIUM.md`).

### Avocação e julgamento de casos

O Dominatium não tem um processo especial para "avocar" um caso — julgar um recurso ou arbitrar uma
contestação (Colônia, Art. I; substituição de líder técnico, `docs/ADMINISTRACAO_REINO.md`) é uma
decisão ordinária como qualquer outra, sob o mesmo quórum e a mesma maioria simples de peso já
definidos acima — salvo se a matéria for constitucional, caso em que exige 2/3. Qualquer
Rex pode propor que um caso entre em pauta; a partir daí, é uma votação como qualquer
outra.

**Exceção:** abuso de impeachment (Art. IV, "Contenção de abuso do impeachment") não segue esse
fluxo — não é matéria de votação coletiva do Dominatium. É decidido individualmente pelo
Rex do próprio reino do Conselheiro-alvo, sozinho. O Dominatium como um todo só é
chamado a decidir nos dois casos que o Art. IV já prevê: ratificar a remoção de um Conselheiro do
cargo, ou julgar o caso quando o próprio Rex o avoca por extrapolar sua competência
individual.

### Emenda constitucional

1. Qualquer Rex pode propor emenda a esta Carta ou à estrutura institucional.
2. Todos os Rex são notificados, com o texto da proposta e a justificativa.
3. Janela de deliberação de 30 dias antes da votação — mais longa que os prazos operacionais do
   resto desta Carta, dado o peso de alterar o texto fundamental.
4. Vence com maioria qualificada de 2/3 do peso votante. Sem atingir 2/3, a emenda fracassa e o
   texto atual prevalece (mesmo princípio do Art. II — inação/insucesso preserva o status quo).
5. Emenda aprovada entra em vigor imediatamente, salvo se o próprio texto da emenda definir
   vigência diferida.

### Dossiê — Dominatium

| Campo | Resposta |
|---|---|
| Significado | Do latim *dominatus*: autoridade suprema, coletiva e não-pessoal. |
| Âmbito de atuação | Toda a TYTO Global; qualquer matéria que ultrapasse a fronteira de um único reino. |
| Objetivo | Manter uma única estrutura institucional coerente entre reinos autônomos. |
| Quem pode ocupar | Um Conselheiro em exercício, indicado pelo próprio Conselho Régio que representa. |
| Como é nomeado | Eleição interna entre Conselheiros — ver "Eleição do Rex" acima. |
| Duração do mandato | 1 ano, cumprido integralmente; nova eleição obrigatória ao final — ver "Duração do mandato" acima. |
| Como pode ser removido | Não é removível pelo Conselho durante o mandato; perde o cargo automaticamente se deixar de ser Conselheiro, ou por renúncia. |
| Pode renunciar | Sim, a qualquer momento, com efeito imediato — ver "Renúncia" acima. |
| Quem pode supervisioná-lo | Nenhuma autoridade superior — responde ao próprio Conselho que representa (prestação de contas) e, no corpo do Dominatium, aos quóruns e maiorias acima. |
| Quem ele pode nomear | Ninguém individualmente; políticas globais são decididas por voto coletivo. O registro da Guarda Pretoriana é diferente — é ato administrativo de registro, não uma decisão votada (ver Art. VII). |
| Quem ele pode remover | Nenhum cargo diretamente — a remoção efetiva de Conselheiros e Tribunos permanece com os Conselhos. |
| Poderes | Regras globais de XP/Dracmas/cargos · Alterar a Carta (2/3) · Julgar recursos globais · Resolver conflitos entre reinos · Registro central da Guarda Pretoriana |
| Limitações | Não administra diretamente nenhum reino ou Polis; não pode dissolver um Conselho, só arbitrar disputas relativas a ele; decisões estruturais exigem 2/3. |

---

## Artigo III — Conselho Régio

Autoridade máxima sobre o território de um reino, dentro dos limites fixados pelo Dominatium.

### Composição

O número de cadeiras escala com a população do reino, arredondado sempre para cima. "Membro ativo"
é definido uma única vez, para toda esta Carta, em `docs/MEMBRO_ATIVO.md`:

```
assentos(reino) = ⌈ membros_ativos ÷ 10 ⌉      · mínimo = 1 (se membros ≥ 1)
```

1–10 membros → 1 cadeira · 11–20 → 2 · 21–30 → 3 · 31–40 → 4 — e assim por diante. O sistema
recalcula `assentos(reino)` a cada mudança relevante na contagem de membros ativos do reino (entrada,
saída ou inatividade prolongada) e compara contra o número atual de Conselheiros para decidir se
abre uma eleição ou uma votação de exclusão (Art. IV).

Para uma Metrópole, `membros_ativos` nesta fórmula conta só os membros nativos do próprio reino —
nunca os membros de suas Colônias, que não votam nem são elegíveis a uma cadeira do Conselho da
Metrópole (`docs/COLONIAS_E_METROPOLES.md`). É o oposto da fórmula de peso de voto no Dominatium
(Art. II), que soma os membros das Colônias ao total do reino para aquele fim específico.

### Elegibilidade

Somente membros de patente **Comandante ou superior** são elegíveis a uma cadeira do Conselho. O
sistema verifica isso automaticamente pela hierarquia de XP vigente — não é autoavaliação nem
indicação de confiança.

```
Neófito · Escudeiro · Armeiro · Veterano · Mestre de Armas · Desafiante Legionário · Oficial · Centurião
──────────────────────────────────────────────────────────────────────────────────────────────────────
Comandante ✓ · Dom ✓ · Lorde ✓ · Senhor da Guerra ✓ · Suserano ✓ · Monarca ✓ · Kyrios ✓ · Invictus ✓ · Dominus ✓ · Renovek ✓ · Omni ✓
```

### Dever de fomento à prosperidade empresarial

O foco principal do Conselho Régio é fazer com que os projetos, empresas, startups e SaaS da
TYTO no reino prosperem e gerem receita. A TYTO é sócia de todo projeto que abriga, por meio de uma
Holding única cujos sócios são os membros fundadores e todo membro que atinge a patente Kyrios (antes chamada Dominador)
(`docs/EMPRESAS.md` Art. 2º) — quanto mais esses negócios ganham, mais a TYTO ganha — então o
critério central de sucesso da administração do Conselho não é só governança em si, é o desempenho
econômico real dos negócios sob sua
responsabilidade. O Conselho zela pelo desenvolvimento da TYTO no reino como um todo, mas este é o
seu objetivo prioritário. Medido pelo desempenho agregado do IPT e do ARR dos projetos do reino já
acompanhados em `docs/CMT_DASHBOARD.md`, sem duplicar essas fórmulas — ver
`docs/ADMINISTRACAO_REINO.md` para o detalhe. O desempenho de cada reino é visível a todos, lado a
lado com os demais reinos, num índice comparativo — não um ranking competitivo aberto como o das
Polis (Art. V), só a prosperidade de cada um exposta lado a lado. Uma Colônia não aparece como
entrada própria nesse índice — seu desempenho é contado dentro do da própria Metrópole
(`docs/COLONIAS_E_METROPOLES.md`). Se esse índice cair por dois
semestres seguidos, o próprio Conselho recebe um alerta preventivo, para agir antes que o problema
se agrave — sem nenhuma consequência automática associada.

Se um projeto específico apresentar a mesma queda sustentada, o Conselho pode exigir um plano de
recuperação do líder técnico e, em último caso, substituí-lo — poder de intervenção real, não só
aprovação de entrada, proporcional ao fato de a TYTO ser sócia do projeto. Sujeito a contestação
perante o Dominatium. Detalhe em `docs/ADMINISTRACAO_REINO.md`, Art. 7º §5º–§8º.

Além dessas ferramentas reativas, o Conselho dispõe de ferramentas proativas de desenvolvimento:
investimento direto do Pote Régio numa empresa, mentoria empresarial dedicada (distinta da
mentoria de missão do Dux Vecturium, Art. VI), Destaque Régio de visibilidade prioritária, e
reconhecimento formal de parcerias entre empresas do reino. Detalhe em `docs/ADMINISTRACAO_REINO.md`,
Art. 7º §9º–§13º.

O crescimento sustentado de IPT ou ARR — o espelho positivo da queda que dispara o plano de
recuperação — também é premiado: elegibilidade automática ao Destaque Régio e um bônus em
Dracmas do Pote Régio ao líder técnico, ambos verificados pelos mesmos dados automáticos de
`docs/CMT_DASHBOARD.md`, nunca por autodeclaração. Detalhe em `docs/ADMINISTRACAO_REINO.md`, Art. 7º
§14º–§16º.

O que é um projeto/empresa/startup/SaaS da TYTO, como ele ingressa, quem responde por ele e como se
encerra — hoje tratado como uma única entidade institucional, sem regime diferente por rótulo — é
definido em `docs/EMPRESAS.md`.

Este dever é exatamente onde o risco de conflito de interesse é maior: um Conselheiro que também
tem participação pessoal num projeto ou empresa do reino se abstém de qualquer decisão que
beneficie diretamente esse negócio — alocação do Pote Régio, aprovação de ingresso, resolução
de conflito que o envolva —, sob o mesmo princípio de impedimento do Art. IV ("interesse material
direto e pessoal").

### Poderes exclusivos vs. sujeitos a aprovação do Dominatium

| Decisão | Conselho decide sozinho | Exige Dominatium |
|---|---|---|
| Administrar o reino; missões e eventos régios e locais | ✅ Exclusivo | — |
| Criar estruturas administrativas; reconhecer e organizar projetos | ✅ Exclusivo | — |
| Nomear/remover Tribunos (Art. V) | ✅ Exclusivo | — |
| Impeachment/exclusão de Conselheiro (Art. IV) | ✅ Exclusivo | — |
| Resolver conflito entre Polis do mesmo reino | ✅ Exclusivo | — |
| Acionar a Guarda Pretoriana, no reino | ✅ Exclusivo | — |
| Eleger o Rex do reino no Dominatium | ✅ Exclusivo | — |
| Emitir moeda para o Pote Régio (mint) | — | ⚠️ Aprovação do Rex no Dominatium (Art. II) |
| Decisão que afeta outro reino ou é de âmbito global | — | ⚠️ Aprovação/decisão do Dominatium |
| Recurso que extrapola a competência do reino | — | ⚠️ Julgamento do Dominatium |
| Alterar regras globais de XP/Dracmas/cargos, ou a própria Carta | — | Exclusivo do Dominatium (2/3) — o Conselho não pode em nenhuma hipótese |

### Contestação de julgamento de disputa

O julgamento de uma disputa de conclusão de missão pelo Conselho pode ser contestado, por
qualquer parte envolvida, perante o Dominatium — a instância concreta do recurso já previsto no
Art. II ("julga recursos contra decisões régias quando a questão for de competência global").
Se o Dominatium não se manifestar, a decisão original do Conselho prevalece — o silêncio segue o
princípio geral do Art. II, status quo prevalece. Um Conselho cujas decisões são repetidamente
revertidas pelo Dominatium fica sinalizado para auditoria, mesmo princípio já aplicado a outras
formas de abuso ou erro sistemático nesta Carta (Art. V, Art. VI).

### Dossiê — Conselheiro

| Campo | Resposta |
|---|---|
| Significado | Assento no Conselho Régio; um entre vários, nunca um poder unipessoal. |
| Âmbito de atuação | O território do reino e suas Polis, dentro das regras globais. |
| Objetivo | Fomentar a prosperidade dos projetos, empresas, startups e SaaS do reino (ver acima); autogoverno régio com representação proporcional ao tamanho do Conselho. |
| Quem pode ocupar | Membro do reino com patente Comandante ou superior (verificação automática). |
| Como é nomeado | Eleição por voto secreto dos Conselheiros em exercício (Art. IV). |
| Duração do mandato | Indefinida — não há prazo fixo; só termina por impeachment ou renúncia (Art. IV). |
| Como pode ser removido | Impeachment por voto dos pares, a qualquer momento; ou exclusão votada, disparada quando o reino encolhe (Art. IV). |
| Pode renunciar | Sim, a qualquer momento, mediante comunicação formal ao Conselho e ao Dominatium (Art. IV). |
| Quem pode supervisioná-lo | O Dominatium, apenas quanto ao cumprimento das regras globais. |
| Quem ele pode nomear | Tribunos (coletivamente, por voto do Conselho); membros da Guarda Pretoriana régia. |
| Quem ele pode remover | Tribunos do próprio reino (por voto do Conselho); membros da Guarda que o próprio Conselho nomeou. |
| Poderes | Ver tabela "Poderes exclusivos vs. sujeitos a aprovação do Dominatium" acima. |
| Limitações | Não contraria regra global; não altera a estrutura institucional (exclusivo do Dominatium). **Pode** acumular a cadeira com um mandato de Tribuno no mesmo reino (Art. V, Art. VIII), sujeito ao impedimento do Art. IV em votações sobre a própria Polis. |

---

## Artigo IV — Eleição, Exclusão e Impeachment de Conselheiros

O Conselho se redimensiona sozinho conforme o reino cresce ou encolhe — nunca por decisão de um
único Conselheiro.

### Quando o reino cresce

1. O sistema recalcula `assentos(reino)` e identifica uma cadeira nova em aberto.
2. Os Conselheiros atuais são notificados.
3. Abre-se uma eleição com prazo definido para candidaturas.
4. Apenas membros elegíveis (Art. III) podem se candidatar.
5. A votação ocorre por **cédula secreta** entre os Conselheiros em exercício.
6. Cada Conselheiro vota em um único candidato.
7. O candidato mais votado ocupa a nova cadeira.

### Quando o reino encolhe

1. O sistema identifica que há Conselheiros em excesso frente a `assentos(reino)`.
2. Os Conselheiros são notificados de que uma cadeira será eliminada.
3. Abre-se uma votação secreta de exclusão.
4. Cada Conselheiro vota em qual colega deve deixar o Conselho.
5. Quem receber mais votos de exclusão deixa a cadeira.
6. O sistema atualiza a composição e o quadro de assentos.

### Impeachment (destituição por justa causa)

Diferente da exclusão acima — que é redimensionamento por encolhimento do reino, sem culpa — o
impeachment é a via de remoção de um Conselheiro por conduta, disparável a qualquer momento,
independentemente do tamanho do reino:

1. **Proposta:** qualquer Conselheiro pode propor o impeachment de outro, a qualquer momento,
   exigindo justificativa por escrito.
2. **Notificação:** todos os Conselheiros votantes são avisados, com o motivo, e o próprio
   Conselheiro-alvo é notificado de que a votação foi aberta contra ele.
3. **Impedimento:** o Conselheiro-alvo é excluído do roster votante — mesmo princípio de "nenhum
   Conselheiro vota sobre a própria exclusão".
4. **Votação:** cédula secreta, três opções — Remover, Manter ou Abster-se. Abstenção conta pro
   quórum, não pra maioria.
5. **Resolução:** mais de 50% dos Conselheiros do roster votando "remover" decide a remoção assim
   que cruzado; o mesmo vale pro lado "manter". Empate exato mantém o Conselheiro (status quo
   prevalece, mesmo princípio do Art. II).
6. **Efeito:** a cadeira vaga imediatamente. Se o reino ainda tiver ao menos um Conselheiro em
   exercício, a vaga segue o mesmo processo "Quando o reino cresce" acima (candidatura, cédula
   secreta entre os Conselheiros remanescentes). Se o impeachment removeu o **único** Conselheiro
   do reino, aplica-se "Vacância total do Conselho", abaixo.

#### Contenção de abuso do impeachment

Três propostas de impeachment consecutivas contra o mesmo Conselheiro, todas resolvidas como
"Manter", dentro de uma janela de 5 meses, são notificadas automaticamente ao Rex do reino
no Dominatium — sinal de possível uso vexatório da via de impeachment, e não de um problema real de
conduta (que já teria sido resolvido nas votações anteriores).

1. Enquanto o caso estiver sob análise do Rex, nenhuma nova proposta de impeachment
   contra o mesmo alvo pode ser aberta.
2. O Rex decide entre: arquivar o caso (sem indício de abuso); registrar advertência
   formal contra o(s) proponente(s) recorrente(s); suspender, por 3 meses, o direito desse(s)
   proponente(s) de propor novo impeachment contra o mesmo alvo; determinar a remoção do(s)
   proponente(s) do Conselho, se confirmado abuso deliberado ou coordenado — sujeita a ratificação
   do Dominatium, dado o peso da decisão; ou avocar o caso ao Dominatium, se extrapolar sua própria
   competência.
3. O caso permanece pendente de decisão do Rex até ser resolvido — sem prazo que force
   uma decisão automática.

### Renúncia

Um Conselheiro pode renunciar ao cargo a qualquer momento, mediante comunicação formal ao próprio
Conselho e ao Dominatium. A renúncia produz efeito imediato, independentemente de aprovação. A
cadeira vaga e segue o mesmo efeito do impeachment (item 6 acima): substituição pelos Conselheiros
remanescentes, ou "Vacância total do Conselho" se não sobrar nenhum.

### Vacância total do Conselho

Só ocorre, na prática, em reino com um único assento (Art. III): se o único Conselheiro sai — por
impeachment ou renúncia — o reino fica sem nenhum Conselheiro em exercício, e o processo padrão de
"eleição pelos Conselheiros remanescentes" não tem quem vote. Regras específicas para esse caso:

1. **Administração interina:** o Dominatium administra a nação até o resultado da nova eleição. Se
   o reino administrar Colônias (`docs/COLONIAS_E_METROPOLES.md`), a administração interina do
   Dominatium se estende a elas, pelo mesmo período.
2. **Eleição por voto popular:** como não há Conselheiro em exercício para eleger o substituto, a
   vaga é preenchida por voto popular direto dos membros do reino — via de exceção ao princípio
   geral do Art. III/IV de que cadeiras são preenchidas por voto de Conselheiros. A janela e os
   prazos de candidatura seguem os já estabelecidos para eleição de Conselheiro.
3. **Aprovação do Dominatium:** o resultado do voto popular exige aprovação do Dominatium antes de
   tomar posse.
4. **Candidato reprovado:** se o Dominatium reprovar o candidato mais votado, ele fica impedido de
   se candidatar a qualquer eleição por 3 meses, e o processo de voto popular reabre.

### Quórum, empate, abstenção e impedimento

- **Quórum:** metade mais um dos Conselheiros em exercício deve votar (participar ou abster-se)
  para a votação valer.
- **Abstenção:** conta para o quórum, não conta para a maioria — a apuração é feita sobre os votos
  não-abstidos.
- **Empate em eleição** (candidatos novos): segundo turno apenas entre os empatados; persistindo o
  empate, sorteio público e auditável.
- **Empate em exclusão** (Conselheiros em exercício): desempate pelo **menor tempo de mandato** —
  quem chegou por último ao Conselho deixa a cadeira, preservando a continuidade institucional dos
  mais antigos.
- **Impedimento (recusal):** nenhum Conselheiro vota sobre a própria exclusão ou impeachment;
  nenhum Conselheiro vota em eleição de Tribuno na qual ele próprio é candidato (Art. V); qualquer
  Conselheiro com interesse material direto e pessoal em uma matéria deve se abster dela.
- **Consequência da violação:** este é o princípio geral de impedimento referenciado em toda esta
  Carta — Tribuno (Art. V, Acúmulo com Conselheiro), fomento à prosperidade (Art. III), e qualquer
  outra hipótese de impedimento nomeada alhures. Um voto lançado por quem deveria estar impedido é
  nulo — não conta para quórum nem para maioria, e a decisão é recontada sem ele. Um padrão de
  violações repetidas pela mesma pessoa é sinalizado para auditoria do Dominatium, mesmo princípio
  já aplicado às demais formas de abuso desta Carta.

---

## Artigo V — Tribuno

O Tribuno não é escolhido por voto direto dos membros da sua Polis; é eleito pelos Conselheiros do
reino, exigindo aprovação da **maioria dos Conselheiros** para assumir o cargo. Isso mantém a Polis
dentro da mesma cadeia de prestação de contas que o resto do reino, em vez de criar um mandato
popular paralelo ao Conselho.

Elegibilidade mínima: patente **Centurião ou superior** — o primeiro degrau de "liderança de
equipe" na hierarquia, propositalmente mais acessível que a cadeira de Conselheiro, já que a Polis
é a unidade de liderança mais local.

### Processo eleitoral

1. Candidatura: por autocandidatura de membro elegível, ou por indicação de qualquer Conselheiro.
2. **1º turno:** cédula secreta, um voto por Conselheiro. Vence quem obtiver mais de 50% dos votos
   não-abstidos.
3. Sem maioria no 1º turno, abre-se **2º turno** apenas entre os dois candidatos mais votados — ou
   todos os empatados na segunda posição, se houver empate no corte.
4. No 2º turno, vence quem tiver mais votos; empate no 2º turno é resolvido por sorteio público e
   auditável.
5. Substituição/destituição: mesma maioria (>50% dos Conselheiros) em nova votação, disparável a
   qualquer momento pelo Conselho.

### Duração do mandato

O mandato do Tribuno dura um ano a partir da posse. Ao completar um ano, renova-se automaticamente
por igual período, sem necessidade de nova votação. A renovação só é interrompida se, antes ou no
aniversário do mandato, um Conselheiro disparar o mesmo processo de destituição previsto no item 5
acima, desta vez fundamentado em não-renovação — aplicam-se as mesmas regras de maioria,
notificação e impedimento.

### Renúncia

O Tribuno pode renunciar ao cargo a qualquer momento, mediante comunicação formal ao Conselho
Régio. A renúncia produz efeito imediato, independentemente de aprovação, e a Polis segue o
mesmo "Processo eleitoral" já descrito para preencher a vaga.

### Vacância por mudança de Polis

A elegibilidade ao cargo de Tribuno exige filiação à própria Polis (`users/{uid}.polisId` igual ao
da Polis governada). Se o Tribuno em exercício muda de Polis, ele deixa de satisfazer esse
requisito e o cargo vaga imediatamente — mudar de Polis não é motivo de destituição por falta, é
simples perda de elegibilidade territorial (o cargo é ligado à Polis, não à patente do titular, que
nunca cai):

1. **Vacância automática:** ao mudar de Polis, o Tribuno perde o cargo na Polis de origem no mesmo
   instante — não precisa de votação do Conselho, porque não há decisão a tomar, só a constatação
   de que o requisito territorial deixou de ser cumprido.
2. **Notificação obrigatória ao Conselho:** o Conselho Régio do reino é notificado
   imediatamente da vacância e do motivo (mudança de Polis do titular).
3. **Nova eleição:** a Polis que ficou sem Tribuno segue o mesmo "Processo eleitoral" já descrito
   acima (abertura por qualquer Conselheiro ou admin do reino, candidatura, 1º/2º turno) — sem
   prazo de carência.

### Continuidade durante vacância

Enquanto a Polis estiver sem Tribuno — por destituição, não-renovação, renúncia ou vacância por
mudança de Polis — as responsabilidades do cargo, inclusive os poderes exclusivos deste artigo, são
exercidas pelo Conselho Régio, até a posse do novo Tribuno. Toda missão local, solicitação
pendente, mediação em aberto e nomeação de responsável operacional já feita permanece vinculada à
Polis, não ao titular anterior — é assumida sem necessidade de revalidação, primeiro pelo Conselho
durante a vacância, depois pelo novo Tribuno ao tomar posse.

### Acúmulo com cadeira de Conselheiro

Um Conselheiro pode ser eleito Tribuno de uma Polis do mesmo reino, e mantém as duas posições
simultaneamente (Art. VIII). A salvaguarda contra conflito de interesse não é a exclusividade de
cargos, mas o impedimento já previsto no Art. IV: esse Conselheiro-Tribuno se abstém de qualquer
votação do Conselho que trate especificamente de recursos, aprovações ou disputas envolvendo a
própria Polis.

### Deveres de prestação de contas

O Tribuno presta contas ao Conselho Régio a cada seis meses, por meio de um relatório composto
a partir dos registros já obrigatórios de orçamento, missões locais, mediações e solicitações ao
Conselho — incluindo acionamentos da Guarda Pretoriana solicitados e seu resultado — da Polis
(`docs/ADMINISTRACAO_POLIS.md`), complementado, a critério do titular, por um resumo de contexto.
O relatório é público aos membros da própria Polis; os registros de mediação nele incluídos são
anonimizados, sem identificar as partes envolvidas. O conteúdo completo, com identificação,
permanece acessível ao Conselho Régio para fins de auditoria e às próprias partes envolvidas, em
caso de contestação.

### Engajamento comunitário

É dever do Tribuno promover o engajamento e a comunhão entre os membros da própria Polis — não
apenas administrar recursos, mas cultivar o relacionamento entre eles, prevenindo isolamento e
fragmentação dentro da comunidade local. O cumprimento desse dever é medido, entre outros
indicadores, pela participação de membros em missões e eventos locais — ver "Índice de
Prosperidade da Polis" em `docs/ADMINISTRACAO_POLIS.md`.

### Contestação de mediação

Uma mediação de conflito interno conduzida pelo Tribuno pode ser contestada por qualquer parte
envolvida, pelo mesmo mecanismo de disputa já existente na plataforma. As demais decisões
exclusivas do Tribuno — uso de orçamento já concedido, missões e eventos locais — não são
individualmente contestáveis, por já estarem limitadas ao orçamento concedido pelo Conselho.

Uma mediação revertida por contestação, quando repetida, é sinalizada para auditoria do Conselho
Régio — mesmo mecanismo já previsto para o Dux Vecturium (Art. VI) e para a liderança de
projeto (`docs/XP.md` Art. 4º §3º).

### Poderes exclusivos vs. sujeitos a aprovação do Conselho

| Decisão | Tribuno decide sozinho | Exige Conselho |
|---|---|---|
| Usar recursos já concedidos à Polis | ✅ Exclusivo | — |
| Missões e eventos locais dentro do orçamento | ✅ Exclusivo | — |
| Nomear responsáveis operacionais locais | ✅ Exclusivo | — |
| Mediar conflito interno da Polis | ✅ Exclusivo³ | — |
| Investir no orçamento já concedido numa empresa da Polis | ✅ Exclusivo⁴ | — |
| Conceder Destaque Local a uma empresa da Polis | ✅ Exclusivo⁴ | — |
| Reconhecer Parceria Local entre empresas da Polis | ✅ Exclusivo⁴ | — |
| Solicitar recursos além do já concedido | — | ⚠️ Aprovação¹ ³ |
| Criar estrutura administrativa local permanente | — | ⚠️ Aprovação¹ |
| Decisão que afeta outra Polis ou o reino | — | ⚠️ Aprovação² |
| Acionar a Guarda Pretoriana | — | ⚠️ Aprovação² |

Toda solicitação da coluna "Exige Conselho" deve ser respondida em até 7 dias corridos a partir da
abertura.

¹ **Recurso adicional e estrutura administrativa permanente:** se o prazo expirar sem que nenhum
Conselheiro tenha votado — abstenção total —, a solicitação é considerada aprovada
automaticamente. Exceção deliberada ao princípio geral de que a inação favorece o status quo (Art.
II): aqui, favorece a autonomia operacional da Polis, não a paralisia por omissão do Conselho — o
risco é baixo, escopado à própria Polis e reversível.

² **Decisão que afeta outra Polis/o reino, e acionamento da Guarda Pretoriana:** a aprovação
automática por silêncio **não se aplica**. Se o prazo expirar sem votação, a solicitação permanece
pendente, não aprovada — aqui a inação segue o princípio geral do Art. II (status quo prevalece),
porque a decisão afeta terceiros que não a solicitaram ou aciona um time com acesso a sistemas
sensíveis, e exige decisão ativa do Conselho, não silêncio.

**O Tribuno não pode, em nenhuma hipótese:** contrariar regras globais ou régias; criar ou
extinguir reinos; alterar sistemas globais de XP ou Dracmas; modificar a estrutura régia;
declarar independência da própria Polis; ou interferir diretamente na administração de outra
Polis.

³ **Taxa de admissão:** ver "Taxa de admissão" abaixo — abrir qualquer uma das duas instâncias
marcadas exige pagamento prévio em Dracmas.

⁴ **Fomento local:** detalhe completo em `docs/ADMINISTRACAO_POLIS.md` Art. 11º — mesmas
ferramentas que o Conselho já exerce sobre o reino (Art. III, "Dever de fomento à prosperidade
empresarial"), em escala de Polis. Exclusivo dentro do orçamento já concedido; se exceder o saldo
disponível, segue o mesmo caminho de "Solicitar recursos além do já concedido" acima. O Tribuno com
participação pessoal na empresa beneficiada se abstém, mesmo impedimento do Art. IV. Nenhuma
ferramenta de fomento local dá ao Tribuno poder sobre o líder técnico do Projeto — plano de
recuperação e substituição continuam exclusivos do Conselho Régio (`docs/ADMINISTRACAO_REINO.md`
Art. 7º §5º-§8º).

### Taxa de admissão

Duas instâncias da tabela acima só são admitidas mediante pagamento prévio, em Dracmas, por quem
abre o pedido:

| Instância | Quem paga | Valor |
|---|---|---|
| Pedido de mediação de conflito interno, ao Tribuno | Membro que abre o caso | A definir pelo Conselho Régio |
| Solicitação de recursos além do já concedido, ao Conselho | Tribuno, da própria carteira (não do orçamento da Polis) | A definir pelo Conselho Régio |

A taxa é debitada no ato da abertura, não no julgamento, e **não é reembolsável** — permanece
devida mesmo que o pedido seja indeferido (`docs/DRACMAS.md`). Nenhum valor institucional foi
fixado ainda; até que o Conselho Régio o faça, as duas instâncias seguem sem custo, mesmo
tratamento já dado à taxa da CMT em `docs/MARKETPLACE.md`. Um membro sem saldo suficiente para a
taxa não pode abrir a instância.

---

## Artigo VI — Dux Vecturium

Cargo funcional, não territorial. O Dux Vecturium instrui e mentora outros membros no cumprimento
de missões — atua onde quer que haja um membro disposto a aceitar orientação.

### Elegibilidade

O Dominatium fixa, como política global (Art. II), a patente mínima exigida para a concessão da
condição de Dux Vecturium. Cada Conselho Régio pode exigir critério adicional — de patente ou de
reconhecimento — acima desse piso, mas nunca abaixo dele.

### Fluxo de mentoria

1. O Dux seleciona um membro e visualiza as missões em que esse membro está inscrito.
2. Escolhe uma missão e **registra sua participação como instrutor antes da conclusão** — nunca
   depois.
3. O membro mentorado precisa **confirmar** a mentoria para que ela valha; um Dux não pode se
   anexar a uma missão sem o consentimento do executante.
4. O Dux auxilia durante a execução.
5. Concluída a missão, o sistema registra os dois papéis: **Executante** (responsável pela missão)
   e **Instrutor** (Dux Vecturium que prestou auxílio).

### Divisão de recompensa

```
Executante:     100% XP + 100% Dracmas da missão (inalterado)
Dux Vecturium:  +40% XP + 40% Dracmas da missão (adicional, não descontado do executante)
```

> **Exemplo — missão de 1.000 XP + 500 Dracmas:** Executante recebe +1.000 XP / +500 Dracmas
> (cheio, como se não houvesse Dux). Dux Vecturium recebe, adicionalmente, +400 XP / +200 Dracmas.

### Contenção de abuso

- Registro **antes** da conclusão bloqueia reivindicação retroativa de crédito;
- Exige **consentimento do mentorado** — impede anexação silenciosa;
- Limite de **3 mentorias simultâneas em curso** por Dux — uma quarta só pode ser registrada quando
  uma das três anteriores se conclui ou se encerra, evitando anexação em massa a missões alheias;
- O par Dux–executante repetido em excesso, em missões triviais, fica sinalizado para auditoria do
  Conselho Régio com jurisdição sobre as missões envolvidas;
- Uma mentoria fraudulenta pode ser **contestada** pelo mesmo mecanismo de disputa de conclusão de
  missão já existente na plataforma — julgada pelo Conselho Régio com jurisdição sobre a missão
  mentorada, independentemente de qual reino concedeu a condição ao Dux. Se procedente, o Dux perde
  a recompensa de 40% obtida indevidamente, e o Conselho julgador comunica o resultado ao Conselho
  que concedeu a condição, para que este delibere sobre eventual revogação.

### Acúmulo com outros cargos

O Dux Vecturium não detém poder político (Art. VIII — três eixos independentes de cargo,
hierarquia e função). Por isso, a condição acumula livremente com qualquer outro cargo — inclusive
Conselheiro, Tribuno e Rex — sem impedimento ou necessidade de afastamento.

### Efeito de mudança de reino

A condição de Dux Vecturium não é territorial e não se vincula ao reino de residência do membro após
a concessão. Mudar de reino não revoga a condição — apenas os motivos previstos no Dossiê abaixo o
fazem.

### Registro

A concessão da condição de Dux Vecturium e cada mentoria por ele registrada seguem os termos de
`docs/REGISTRO_DUX.md`, espelhando o mesmo tratamento já dado ao mandato de Conselheiro, Tribuno e
Rex.

### Dossiê — Dux Vecturium

| Campo | Resposta |
|---|---|
| Significado | "Condutor da jornada" — mentor funcional, sem território próprio. |
| Âmbito de atuação | Qualquer missão de qualquer membro que aceite mentoria; sem limite territorial. |
| Objetivo | Incentivar instrução ativa entre membros, recompensando quem efetivamente contribui. |
| Quem pode ocupar | Membro que atenda à patente mínima global fixada pelo Dominatium (Art. II) e ao critério adicional, se houver, do Conselho de seu reino. |
| Como é nomeado | Concessão do cargo pelo Conselho Régio (não é autodeclarável). |
| Como pode ser removido | Pelo Conselho que o concedeu, a qualquer momento, ou por abuso comprovado via contestação de mentoria julgada pelo Conselho com jurisdição sobre a missão mentorada. |
| Quem pode supervisioná-lo | O Conselho que concedeu a condição, quanto à sua manutenção; qualquer Conselho com jurisdição sobre uma missão mentorada, quanto à contestação daquela mentoria específica. |
| Quem ele pode nomear/remover | Ninguém — cargo sem subordinados. |
| Poderes | Registrar-se como instrutor (com aceite do mentorado). |
| Acúmulo com outros cargos | Livre — ver "Acúmulo com outros cargos" acima. |
| Efeito de mudança de reino | Nenhum — ver "Efeito de mudança de reino" acima. |
| Limitações | Não pode reivindicar crédito retroativo; não tem poder político ou territorial. |

---

## Artigo VII — Guarda Pretoriana

A Guarda Pretoriana é o corpo técnico de **cibersegurança** da TYTO: profissionais responsáveis por
garantir a segurança dos projetos, empresas e da comunidade que opera dentro da TYTO. Ela protege
o patrimônio digital da TYTO — código, infraestrutura, dados, credenciais — e a própria comunidade
que a compõe, assim como o Artigo I protege o território institucional. **Ela não possui poder
político próprio:** não delibera, não pune por conta própria, não substitui o Dominatium, os
Conselhos ou os Tribunos — atua sobre a superfície técnica a pedido deles, dentro do que já foi
decidido ou dentro de protocolos de segurança já ratificados.

A composição, as responsabilidades técnicas e o fluxo de acionamento da Guarda são regidos por
`docs/GUARDA_PRETORIANA.md`.

```
DOMINATIUM ──┐
             ├── solicita atuação ──▶ GUARDA PRETORIANA ── executa ── registra e presta
CONSELHO ────┤                        (audita · protege · responde   contas ao Dominatium
             │                         a incidente · sem voto)
TRIBUNO* ────┘
```
*O Tribuno não solicita a Guarda diretamente — a solicitação é sempre dirigida ao Conselho
Régio; é o Conselho, uma vez aprovado o pedido, quem aciona a Guarda em nome da Polis.

### Dossiê — Guarda Pretoriana

| Campo | Resposta |
|---|---|
| Significado | Do latim *praetoriani*: guarda de elite — aqui, elite técnica de segurança, não força política. |
| Composição | Profissionais de cibersegurança (aplicação, infraestrutura, resposta a incidente) — membros internos com essa competência comprovada, ou colaboradores externos contratados para o papel. |
| Objetivo | Segurança dos projetos, empresas e da comunidade da TYTO: prevenir, detectar e responder a incidentes; auditar antes que virem incidente. |
| Quem pode integrar | Membros/colaboradores indicados pelo Conselho Régio do seu reino, sujeitos a registro central. |
| Quem pode nomear | O Conselho Régio propõe; o Dominatium ratifica no registro central — ato administrativo de registro, não uma votação (não é "avocação e julgamento de caso", Art. II) — nenhum reino mantém uma força de segurança não-registrada. |
| Quem pode destituir | Quem nomeou (o Conselho) a qualquer momento; ou o Dominatium, por avocação, em caso de abuso ou incompetência comprovados. |
| Quem pode solicitar atuação | Dominatium (qualquer matéria global); Conselho Régio (dentro do seu reino, inclusive em nome de uma Polis, mediante solicitação do Tribuno); qualquer projeto, empresa ou comunidade de uma Polis da TYTO pode reportar um incidente ativo diretamente à Guarda para triagem, sem depender de aprovação prévia. |
| Quem paga pela atuação | O Conselho Régio, com Dracmas do Pote Régio — nunca do orçamento pessoal do solicitante ou da Polis. |
| Situações que permitem intervenção | Responder a um incidente de segurança já sinalizado (vazamento, invasão, comprometimento de credencial); auditoria de segurança de um projeto/empresa antes ou depois do lançamento; proteger a integridade técnica de um processo eleitoral ou financeiro (Art. II, IV, V) contra ataque, não contra resultado indesejado; remediar vulnerabilidade já identificada; proteger a comunidade de uma Polis (canais de comunicação, dados de membros, eventos locais) — ver `docs/GUARDA_PRETORIANA.md` para o escopo detalhado. |
| Limites e prevenção de abuso | Não inicia política própria; não julga conduta de membros (isso é do Conselho/Dominatium); não acessa sistema ou dado fora do escopo do incidente/auditoria autorizado. Toda intervenção é registrada (quem autorizou, escopo, ação tomada), auditável pelo Dominatium e contestável pelo mecanismo de disputa. Membro que agir sem autorização válida, ou fora do escopo concedido, é destituível de imediato. |

---

## Artigo VIII — Cargo, Hierarquia e Função

Três eixos independentes. Um cargo nunca substitui o nível de XP, e o nível de XP nunca substitui
o cargo.

| Eixo | O que é | Determina | Como se ganha |
|---|---|---|---|
| 1 — Nível hierárquico | Progressão por XP, de Neófito a Omni | Ritmo de evolução do membro | Acúmulo de XP |
| 2 — Cargo institucional | Conselheiro, Tribuno, Rex no Dominatium | Autoridade política | Eleição |
| 3 — Função operacional | Dux Vecturium, Guarda Pretoriana | Responsabilidade prática | Concessão |

Um membro pode ocupar posições em todos os três eixos ao mesmo tempo, e nenhuma delas substitui a
outra. O Eixo 2 é o único em que a própria Carta permite acumular **dois** cargos institucionais
na mesma pessoa: Conselheiro e Tribuno (Art. V) — nesse caso, o impedimento do Art. IV, não a
exclusividade de cargo, é o que evita conflito de interesse.

Exemplos de combinação válida:

- `Centurião` + Tribuno
- `Comandante` + Dux Vecturium
- `Monarca` + Conselheiro
- `Comandante` + Conselheiro + Tribuno

**Não existe queda de patente** (Eixo 1) — XP é estritamente monotônico e, uma vez alcançado, um
patamar é permanente (ver `docs/XP.md`). Por isso, a perda de um cargo institucional (Eixo 2) só
acontece pelo processo de remoção do próprio cargo — exclusão votada, destituição, renúncia, ou
perda do requisito territorial no caso do Tribuno (Art. III, Art. V) — nunca por retrocesso de
patente, que esta Carta não admite.

O Mercador (Art. X) fica fora deste modelo por completo — não é membro da TYTO.club, então não
ocupa nenhum dos três eixos acima; sua posição é comercial, regida por `docs/MERCADOR.md`.

---

## Artigo IX — Matriz de Autoridade

| Decisão / poder | Dominatium | Conselho Régio | Tribuno | Dux Vecturium | Guarda Pretoriana | Mercador |
|---|---|---|---|---|---|---|
| Regras globais de XP/Dracmas/cargos | Exclusivo | — | — | — | — | — |
| Alterar a Carta / estrutura institucional | Voto 2/3 | — | — | — | — | — |
| Julgar recursos de âmbito global | Exclusivo | Parte interessada | — | — | — | — |
| Administrar um reino / política régia | Fiscaliza | Exclusivo | — | — | — | — |
| Fomentar prosperidade de projetos/empresas do reino | Fiscaliza (IPR) | Exclusivo | — | — | — | — |
| Fomentar prosperidade de empresas da própria Polis | — | Aprova exceções | Exclusivo | — | — | — |
| Reconhecer Parceria Inter-Reino | Decide | Propõe/consente | — | — | — | — |
| Substituir líder técnico de projeto malsucedido | Julga contestação | Voto simples | — | — | — | — |
| Conceder independência a Colônia | Julga integridade† | Voto simples (Metrópole, preliminar)† | — | — | — | — |
| Nomear / remover Tribuno | — | Voto >50% | Sujeito ao voto | — | — | — |
| Impeachment/exclusão de Conselheiro | Recebe abuso (§10º) | Voto >50% | — | — | — | — |
| Julgar disputa de missão / contestação | Julga o recurso | Julga em 1ª instância | — | — | — | — |
| Eleger Rex no Dominatium | Recebe o eleito | Voto interno | — | — | — | — |
| Administrar uma Polis / missões locais | — | Aprova exceções | Exclusivo | — | — | — |
| Alocar recursos além do já concedido à Polis | — | Aprovação | Solicita | — | — | — |
| Mentorar execução de missão | — | Concede o cargo | — | Exclusivo | — | — |
| Acionar/executar atuação da Guarda Pretoriana | Pode solicitar | Pode solicitar; aciona em nome da Polis* | Nunca solicita diretamente* | — | Exclusivo | — |
| Vender serviço da TYTO ou de empresa autorizada | — | Convida/revoga; fixa comissão | — | — | — | Exclusivo |
| Iniciar política ou punição por conta própria | — | — | — | — | Sem autoridade | Sem autoridade |

\* O Tribuno nunca solicita a Guarda diretamente — o pedido em nome da Polis é sempre dirigido ao
Conselho Régio, que aciona a Guarda se aprovar (Art. V, Art. VII).

† A decisão do Conselho da Metrópole é preliminar, sujeita a ratificação popular dos membros da
própria Colônia, que decide o mérito final (`docs/COLONIAS_E_METROPOLES.md` Art. 4º–5º); o
Dominatium não julga esse mérito, só a integridade do processo (mesmo Regulamento, Art. 6º §4º).

**Legenda:** *Exclusivo* decide sozinho, sem votação de terceiros · *Voto* decidido por votação do
próprio corpo · *Aprovação* exige autorização de instância superior · *Fiscaliza/Solicita*
envolvido, mas não decide sozinho · *—* sem competência sobre a matéria.

---

## Artigo X — Mercador

O Mercador é quem vende, a clientes externos ou pelo Mercado (Marketplace) da TYTO, os serviços da
própria TYTO como softhouse e, mediante autorização, os serviços de empresas/projetos membros — a
força comercial da TYTO enquanto negócio. **É o único papel institucional aberto a quem não é
membro do Clube**: não acumula patente, não vota, não é elegível a nenhum cargo dos Art. II a VII,
e sua relação com a TYTO é comercial, formalizada por convite — nunca por filiação.

A composição, o convite, o escopo comercial e a remuneração do Mercador são regidos por
`docs/MERCADOR.md`.

### Dossiê — Mercador

| Campo | Resposta |
|---|---|
| Significado | Comerciante — quem vende os serviços da TYTO e das empresas do grupo a clientes, dentro e fora da comunidade. |
| É membro da TYTO.club? | Não — acesso comercial por convite, não por filiação. |
| Âmbito de atuação | Um único reino — o convite vale só para o reino que o concedeu, sob o Conselho Régio dele. |
| Objetivo | Vender os serviços da TYTO (softhouse) livremente, e os de empresas membros mediante autorização do líder técnico de cada uma. |
| Como ingressa | Convite discricionário do Conselho Régio — nunca eleição, nunca autoindicação. |
| Como é destituído | Revogação do convite, a qualquer momento, pelo Conselho que o concedeu — sem processo de destituição, por não ser cargo eletivo. |
| Remuneração | XP de reconhecimento (não confere patente) + comissão de 15%–30% do lucro do contrato, percentual fixado pelo Conselho contrato a contrato; em contratos recorrentes, a comissão é mensal, por um período determinado. |
| Limites | Não tem poder político; não vende serviço de empresa sem autorização; não fixa a própria comissão; convite revogável de imediato em caso de venda não autorizada. |

---

## Emenda e vigência

Esta Carta e seus Regulamentos complementares vigoram por si — desde a ratificação, regem a
conduta dos membros e servem de base para toda legislação e decisão institucional.

Esta Carta só pode ser alterada pelo Dominatium, por maioria de 2/3 do peso votante (Art. II). O
mecanismo de disputa de conclusão de missão já existente na plataforma — Conselheiros com escopo
de reino votando sobre contestações — é o precursor direto do Conselho Régio aqui definido, e
deve ser absorvido por ele: quem hoje vota disputas de missão como administrador passa a votá-las
como Conselheiro eleito, sob esta Carta.

Ver também: versão visual publicada como artifact (diagramas, matriz interativa). Documentos
complementares: `docs/TRIBUNO.md` (dossiê
completo do cargo, Art. V), `docs/XP.md` (regra de que XP nunca regride, Art. III/VIII),
`docs/GUARDA_PRETORIANA.md` (dossiê completo, Art. VII), `docs/ADMINISTRACAO_POLIS.md` (recursos e
operação do dia a dia de uma Polis, Art. V), `docs/ADMINISTRACAO_REINO.md` (recursos do Conselho
Régio para administrar o reino, Art. III), `docs/REGISTRO_CONSELHEIROS.md` (como o registro de
Conselheiros deve funcionar, Art. III/IV), `docs/REGISTRO_TRIBUNOS.md` (o mesmo tratamento para o
mandato de Tribuno, Art. V), `docs/POLIS.md` (o que é uma Polis, Art. I),
`docs/COLONIAS_E_METROPOLES.md` (definição completa de Colônia e Metrópole, Art. I),
`docs/REGISTRO_REX.md` (o mesmo tratamento para o mandato de Rex, Art. II),
`docs/REGISTRO_DUX.md` (o mesmo tratamento para a condição de Dux Vecturium e suas mentorias,
Art. VI), `docs/MEMBRO_ATIVO.md` (o que conta como "membro ativo" em toda fórmula desta Carta),
`docs/MERCADOR.md` (dossiê completo do Mercador, convite, escopo comercial e remuneração, Art. X),
`docs/REGISTRO_MERCADORES.md` (o mesmo tratamento de registro histórico para convites de Mercador e
contratos fechados, Art. X), `docs/EMPRESAS.md` (definição, ingresso, território, líder técnico e
encerramento de um Projeto da TYTO, Art. III), `docs/TESTES_BETA.md` (programas de teste abertos à
comunidade e recompensa por feedback, Art. III), `docs/HACKATHON_EMPRESARIAL.md` (competição cujo
desafio é um problema real de um Projeto, Art. III), `docs/TORNEIOS.md` (quadro geral de torneio —
Hackathon, Hacking, Comercial e outros —, quem promove e como recompensa, Art. III/V),
`docs/TORNEIO_DESIGN.md` (torneio de UI/UX, aberto também a não membros, Art. III/V),
`docs/CREDITO_DE_MERITO.md` (registro e conversão em XP do mérito de não-membro, Art. III),
`docs/COMUNIDADE_E_CLUBE.md` (camadas de Visitante, Comunidade e Clube, e ingresso pago em Dracmas,
Art. III), `docs/PROTOCOLO_COMUNIDADE_EXTERNA.md` (engajamento, gamificação e recrutamento da
comunidade do Discord, Art. III/X), `docs/MANUAL_INTEGRACAO_E_GESTAO.md` (manual consolidador de
comunidade externa, torneios, gestão de Projeto e fomento territorial, Art. III/V/X) e
`docs/INVESTIMENTO_COLETIVO.md` (aporte voluntário de membros num Projeto e retorno vinculado ao
bônus de desempenho de caixa, Art. III).
