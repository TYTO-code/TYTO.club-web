# XP — Regulamento de Progressão

> Regulamento complementar à `CARTA_INSTITUCIONAL.md` (Art. III, VIII) e ao Regimento Interno (O
> Códice) §3. Rege o que é o XP, como ele é concedido, e a escala de patentes que ele determina.

## Artigo 1 — Natureza do XP

O XP (Experiência) é a medida oficial de mérito acumulado de cada membro da TYTO, e a única
métrica que determina sua patente.

**§1º.** O XP é estritamente irrevogável. Uma vez concedido, não é removido, descontado ou
revertido por nenhum motivo — nenhuma penalidade, disputa, destituição ou decisão administrativa
pode subtrair XP já concedido a um membro.

**§1º-A (exceção única).** O XP concedido por uma conclusão de missão **indevida** é estornado quando a
contestação da conclusão é julgada procedente (Artigo 6). O estorno alcança apenas o XP que aquela missão
concedeu a cada membro contestado — nunca XP de outra origem, e nunca uma penalidade adicional em XP — e não
leva o XP abaixo de zero. Por decorrência do §3º, **a patente já alcançada não é afetada** pelo estorno.

**§2º.** Um membro que cometer falta disciplinar pode perder privilégios, cargo, Dracmas ou a
própria filiação à TYTO, mas nunca o XP já acumulado. As consequências aplicáveis a cada falta
estão definidas no Artigo 6.

**§3º.** A patente de um membro é determinada exclusivamente pelo XP acumulado contra a escala do
Artigo 2. Por decorrência do §1º, a patente de um membro é igualmente irrevogável: uma vez
alcançado, um patamar é permanente. Não existe queda de patente sob nenhuma hipótese — nem por
falta disciplinar, nem por revisão futura dos limiares da escala, que só se aplica à progressão
daí em diante, nunca retroativamente a quem já havia alcançado um patamar.

**§4º.** A perda de um cargo institucional (Conselheiro, Tribuno) rege-se exclusivamente pelo
processo de remoção do próprio cargo, previsto na `CARTA_INSTITUCIONAL.md` Art. IV e V — nunca por
retrocesso de patente, que este Regulamento não admite.

## Artigo 2 — Escala de Patentes

A escala oficial tem 19 patamares, do ingresso à autoridade máxima:

```
Neófito → Escudeiro → Armeiro → Veterano → Mestre de Armas → Desafiante Legionário → Oficial → Centurião
→ Comandante → Dom → Lorde → Senhor da Guerra → Suserano → Monarca → Kyrios → Invictus → Dominus
→ Renovek → Omni
```

| # | Patamar | Limiar de XP |
|---|---|---|
| 1 | Neófito | 0 |
| 2 | Escudeiro | 400+ |
| 3 | Armeiro | 1.600+ |
| 4 | Veterano | 6.400+ |
| 5 | Mestre de Armas | 25.600+ |
| 6 | Desafiante Legionário | 102.400+ |
| 7 | Oficial | 409.600+ |
| 8 | Centurião | 1.638.400+ |
| 9 | Comandante | 6.553.600+ |
| 10 | Dom | 26.214.400+ |
| 11 | Lorde | 104.857.600+ |
| 12 | Senhor da Guerra | 419.430.400+ |
| 13 | Suserano | 1.677.721.600+ |
| 14 | Monarca | 6.710.886.400+ |
| 15 | Kyrios | 26.843.545.600+ |
| 16 | Invictus | 107.374.182.400+ |
| 17 | Dominus | 429.496.729.600+ |
| 18 | Renovek | 1.717.986.918.400+ |
| 19 | Omni | 6.871.947.673.600+ |

**§1º.** Comandante é o patamar mínimo de elegibilidade ao Conselho Régio (`CARTA_INSTITUCIONAL.md`
Art. III); Centurião é o patamar mínimo de elegibilidade a Tribuno (Art. V).

**§2º.** Kyrios (antes chamado Dominador) é a autoridade suprema de uma Holding — visão global e controle direto sobre
ela. Renovek é o arquiteto de expansão: inicia e comanda a criação de novas Holdings ou verticais
além da atual, renovando o alcance da TYTO. Omni é a autoridade onipresente: não administra uma
Holding específica, e sim o ecossistema inteiro de Holdings que a TYTO se tornar — patamar
simbólico, reservado a pouquíssimos. Invictus e Dominus são títulos do nível divino, entre Kyrios e
Renovek. Invictus oferece setup de trabalho de até R$10.000, moldura de perfil exclusiva e mentorias
prioritárias; Dominus oferece assento consultivo (sem voto) nas decisões da Holding, viagem paga de
até R$3.000 por ano e participação na curadoria dos regulamentos.

**§3º.** Regra de cálculo: o patamar 1 (Neófito) começa em 0 XP; o patamar 2 (Escudeiro) exige
400 XP; e **cada patamar seguinte exige exatamente 4 vezes o XP do anterior**, sem exceção
(`XP(n) = 400 × 4^(n−2)`, para n ≥ 2). A regra vive em um único arquivo do código
(`src/constants/tiers.ts`) e esta tabela é a sua forma publicada.

**§4º.** Esta regra substitui os limiares anteriores, que tinham razão de ~7× de Monarca para
Kyrios (então Dominador) e de ~5× nos dois últimos patamares, e valores arredondados nos patamares 3 a 14 (por exemplo,
Escudeiro em 104, Armeiro em 415 e Comandante em 1.702.400). Como Escudeiro passou a exigir 400 XP,
todos os limiares seguintes ficaram cerca de 3,85 vezes maiores que os anteriores (Comandante, por
exemplo, passou de 1.702.400 para 6.553.600 XP). Por decorrência do Art. 1º §3º, a mudança só vale para a
progressão daí em diante, e nunca rebaixa quem já alcançou um patamar. A plataforma aplica isso
assim: a patente de um membro é a **maior** entre a que o XP determina pela escala vigente e a que
ele já tem registrada (`users.tier`); o backend só grava patente igual ou superior à registrada; e
um membro cujo XP ficou abaixo do novo limiar mantém a patente, com a barra de progresso em 0% até
alcançar a faixa seguinte. Nomes antigos de patente (`Elite`, `Barão`, `Comandante de Linha`,
`Desafiante`) são equivalentes aos nomes oficiais correspondentes (Dom, Lorde, Comandante,
Desafiante Legionário). Os limiares desta tabela dependem de ratificação formal pelo Dominatium
(Art. II).

## Artigo 3 — Fontes de XP

O XP é concedido pelas seguintes fontes, mediante verificação por quem tem autoridade para
concedê-lo — nunca por autoavaliação:

| Fonte | Valor |
|---|---|
| Conclusão de missão de projeto/empresa (ClickUp), pela equipe | Padronizado por Tier do projeto (§1º) |
| Conclusão de missão pública de projeto/empresa, por qualquer membro | 60% do padronizado por Tier (§2º) |
| Conclusão de missão (demais fontes) | Valor da missão (`rewardXp`), até 75 XP (§2º-A) |
| Conclusão de missão da comunidade (criada por Conselheiro ou Rex) | Padronizado por Tier da missão: 1.000 a 15.000 (§2º-B) |
| Desafio de programação no Discord | Variável por complexidade |
| Code review de desafios | A definir (§3º) |
| Feat em projeto | Variável por tier do projeto (§4º) |
| Bônus mensal de liderança de projeto | 800 XP/mês |
| Override de liderança sobre missão da equipe | 50% do XP da missão, sujeito ao Art. 4 |
| Mentoria como Dux Vecturium | +40% do XP da missão mentorada (`CARTA_INSTITUCIONAL.md` Art. VI) |
| Participação em evento/competição representando a TYTO | 800 XP |
| Pódio em competição | 1º lugar 13.400 · 2º lugar 5.700 · 3º lugar 2.200 (somado à participação) |
| Contrato fechado para um projeto (ou indicação que resultou nele) | Variável por porte (§5º) |
| Publicação de pesquisa ou artigo científico | A definir |
| Palestra ou apresentação representando a TYTO | A definir |
| Post em rede social da TYTO / vídeo para empresa ou projeto da TYTO | Variável por engajamento (§6º) |
| Fundação de Colônia, por Conselheiro em exercício da Metrópole | 2.000 (§7º) |
| Independência de Colônia, por membro ativo no momento da confirmação | 4.000 (§7º) |

**§1º.** Missões de projeto/empresa são geridas no ClickUp e concluídas pela equipe do Projeto
(`docs/EMPRESAS.md` Art. 5º). O XP de cada uma é **padronizado**, não arbitrado por quem cria a
missão — determinado inteiramente pelo Tier do projeto no momento da conclusão
(`docs/EMPRESAS.md` Art. 9º):

| Tier do projeto | XP por missão |
|---|---|
| 1 — Oficina | 50 |
| 2 — Taberna | 75 |
| 3 — Empório | 100 |
| 4 — Companhia | 150 |
| 5 — Consórcio | 200 |
| 6 — Corporação | 250 |
| 7 — Conglomerado | 350 |
| 8 — Império | 500 |

Os Dracmas da missão continuam variáveis, fixados pelo líder técnico do projeto no ato da criação
da missão (`docs/DRACMAS.md` Art. 2º, "Criação de missão com recompensa") — só o XP é padronizado
por este Artigo. Os valores desta tabela têm o mesmo status provisório dos limiares de Tier que os
originam (`docs/EMPRESAS.md` Art. 9º §3º).

**§2º.** Missão pública (`docs/EMPRESAS.md` Art. 5º §7º): aberta a qualquer membro, sem exigir
ingresso na equipe do Projeto. Concede **60% do valor da tabela padronizada do §1º**, pelo Tier do
projeto no momento da conclusão — proporcionalmente menor que a missão de equipe, porque não passa
pelo crivo de ingresso do Art. 5º §1º–§2º de `docs/EMPRESAS.md`. Este percentual é v1, mesmo status
provisório dos demais valores deste Artigo. Os Dracmas seguem a mesma regra do §1º — variáveis,
pagos da carteira de quem criou a missão.

**§2º-A.** Missão sem projeto (demais fontes) concede o XP fixado por quem a cria, **limitado a 75 XP**
— o valor de uma missão de Tier 2 do §1º. Sem o teto, quem tivesse uma segunda conta conseguiria
comprar XP sem limite pagando 1 Dracma por missão (achado da bateria de invasão, decisão de
28/11/2026). Quem cria a missão não a conclui (nunca por autoavaliação, caput deste Artigo), **salvo o Conselheiro em exercício, que pode concluir a missão que ele mesmo criou** (decisão de 12/12/2026); a exceção não vale para Tribuno, Rex nem membro comum, e a missão só paga com o pool financiado no Ledger.

**§2º-B.** Missão da comunidade é a missão aberta a toda a comunidade, criada por Conselheiro em
exercício, pelo Rex (Dominatium) ou por administrador. Quem a cria não digita o XP: escolhe o Tier da
missão, e o sistema atribui o valor da tabela abaixo — mesmo princípio do §1º (XP padronizado, não
arbitrado). Vale mais que a missão comum porque mobiliza a comunidade inteira e porque é criada por
quem responde institucionalmente por ela:

| Tier da missão | XP |
|---|---|
| Tier I — Chamado | 1.000 |
| Tier II — Convocação | 2.500 |
| Tier III — Campanha | 5.000 |
| Tier IV — Cruzada | 10.000 |
| Tier V — Épico | 15.000 |

I — o Tier é escolhido na criação e não muda depois; o XP pago é sempre o da tabela, nunca um valor
gravado na missão. Os Dracmas seguem variáveis, pagos da carteira de quem criou (`docs/DRACMAS.md`).

II — a conclusão nunca é autodeclarada (caput deste Artigo): o membro envia a conclusão e um
Conselheiro, o Rex ou um administrador — que não seja quem concluiu — confirma ou recusa, com motivo.
Só a confirmação paga. Quem criou a missão não a conclui, salvo o Conselheiro (§2º-A); mesmo então, a confirmação é de outro Conselheiro, Rex ou admin, nunca de quem concluiu.

III — o teto do §2º-A não se aplica à missão da comunidade; continua valendo para toda missão sem
projeto criada por qualquer outro membro, e o Tier de comunidade não pode ser usado por quem não tem
um dos cargos acima.

IV — valores v1 (decisão de 28/11/2026), mesmo status provisório dos demais valores deste Artigo,
vigentes até revisão do Conselho ou do Dominatium.

**§3º.** O code review de soluções enviadas aos desafios de programação do Discord também concede
XP, reconhecendo o trabalho de revisão além do de resolução. O valor ainda não foi fixado; até que
seja, cabe a quem modera os desafios avaliar caso a caso, exigindo que o review seja substantivo.

**§4º.** Feat em projeto é a concessão de XP por um marco relevante alcançado dentro de um projeto
da TYTO — não uma missão pontual, mas um resultado que o move adiante de forma notável. O valor é
proporcional ao Tier do projeto em que o feat ocorre (`docs/EMPRESAS.md` Art. 9º); a avaliação cabe
ao Conselheiro do núcleo responsável pelo projeto, já que "notável" não é um critério redutível à
tabela padronizada do §1º.

**§5º.** Contrato fechado para um Projeto concede XP a quem o conseguiu — o Mercador que fechou
(`docs/MERCADOR.md`), ou, se a origem do cliente foi a indicação de outro membro, também a quem
indicou, desde que a indicação tenha sido registrada antes do fechamento — mesmo princípio "antes
da conclusão" já usado para o Dux Vecturium (`CARTA_INSTITUCIONAL.md` Art. VI) e para a prioridade
entre Mercadores (`docs/MERCADOR.md` Art. 8º). XP escalonado por porte:

| Porte | XP |
|---|---|
| Micro | 100 |
| Pequeno | 300 |
| Médio | 800 |
| Grande | 2.000 |

O critério de valor, em moeda real, que separa um porte do outro ainda não foi fixado — cabe ao
Conselho Régio definir. A concessão cabe ao Conselheiro do núcleo do projeto que recebeu o
contrato, com registro de quem fechou e de quem indicou, se houver.

**§6º.** Posts em canais oficiais da TYTO e vídeos para empresas ou projetos do grupo concedem XP
proporcional ao nível de engajamento da publicação — quanto maior o engajamento, maior o XP. A
fórmula de conversão e a janela de medição ainda não foram fixadas.

**§7º.** Fundação e independência de Colônia concedem XP nos termos de
`docs/COLONIAS_E_METROPOLES.md` Art. 9º §1º e §4º — o primeiro a cada Conselheiro em exercício da
Metrópole no momento em que a Colônia nasce (2.000 XP), o segundo a cada membro ativo da Colônia no
momento em que sua independência é confirmada (4.000 XP) — o dobro do primeiro, por marcar a
conclusão de todo o ciclo de expansão, não só o seu início. Mesmo status provisório dos demais
valores desta tabela, vigente até revisão do Conselho ou do Dominatium.

**§8º.** Desafio de programação e code review no Discord (tabela acima, e §3º) são abertos a
qualquer pessoa do servidor, não só a membro. Quando concluído por quem não é membro da TYTO.club,
o valor da tabela não é pago em XP diretamente — é registrado como Crédito de Mérito, nos termos de
`docs/CREDITO_DE_MERITO.md`, convertido em XP integralmente no ato da filiação.

## Artigo 4 — Liderança de Projeto

Todo projeto da TYTO tem um líder técnico (`docs/EMPRESAS.md` Art. 6º). O exercício da liderança
concede XP nos termos deste artigo.

**§1º.** Bônus mensal fixo de 800 XP para quem exerce a liderança de um projeto, enquanto exercer o
papel.

**§2º.** Ao ser concluída, uma missão executada por um membro da equipe concede ao líder do
projeto, adicionalmente, 50% do XP daquela missão (decisão de 04/12/2026; antes 20%) — cheio para o executante, adicional para o
líder, nunca descontado de quem executou.

**§3º.** Contenção de abuso. Para impedir que a liderança crie missões triviais em série com o
único propósito de coletar o override do §2º, aplicam-se as seguintes regras, cumulativas:

1. **Limite semanal.** A soma do bônus mensal (rateado) com todo o override de 50% recebido pelo
   líder trava em 10.000 XP por semana. Esgotado o limite, missões adicionais concluídas pela
   equipe naquela semana continuam concedendo o XP cheio ao executante, mas não geram mais override
   para o líder.
2. **Vedação de autoconcessão.** O override só se aplica quando o executante é um membro de fato
   da equipe, diferente do líder. O líder não pode atribuir uma missão a si mesmo para coletar
   XP de executante e de liderança sobre a mesma entrega.
3. **Auditoria de padrão.** Um líder que crie muitas missões triviais e de baixo valor,
   repetidamente, para os mesmos poucos executantes, fica sujeito a auditoria do Conselheiro do
   núcleo ou do Conselho Régio.
4. **Contestabilidade.** Um override obtido de forma fraudulenta é contestável pelo mecanismo de
   disputa de missão já existente na plataforma. Se procedente, revertem-se o Dracmas e o XP da recompensa
   indevida, na forma do Artigo 1, §1º-A.

## Artigo 5 — Representação e Competições

**§1º.** A participação em evento ou competição — hackathon, disputa técnica ou equivalente — em
representação da própria equipe, de um projeto, ou da TYTO como um todo, concede 800 XP,
independentemente do resultado.

**§2º.** Colocação em pódio concede XP adicional, somado ao da participação: 13.400 para o 1º
lugar, 5.700 para o 2º, 2.200 para o 3º.

**§3º.** A concessão é validada por quem organizou ou acompanhou oficialmente a representação da
TYTO no evento.

**§4º.** Quando o desafio da competição é um problema real de um Projeto da TYTO, aplica-se
`docs/HACKATHON_EMPRESARIAL.md`, que rege a proposição do desafio e o julgamento, sem alterar os
valores de XP deste Artigo.

## Artigo 6 — Consequências Disciplinares

Nenhuma falta disciplinar resulta em desconto de XP, salvo a exceção única do Artigo 1, §1º-A (estorno
do XP de uma conclusão de missão indevida). As consequências apropriadas, todas preservando o restante do
XP acumulado, são:

| Falta | Consequência |
|---|---|
| Conclusão de missão indevida (disputa procedente) | Reversão do Dracmas **e do XP** da missão (Art. 1º §1º-A); a patente não cai |
| Desrespeito à hierarquia, toxicidade | Suspensão de privilégios, advertência formal, ou expulsão em caso grave |
| Abuso de cargo institucional (Conselheiro, Tribuno) | Destituição do cargo — a patente do membro não é afetada |
| Abuso comprovado por membro da Guarda Pretoriana | Destituição da função |
| Inatividade prolongada (patamares de entrada) | Arquivamento da conta |
| Quebra de confidencialidade | Banimento imediato |
