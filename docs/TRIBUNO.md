# Tribuno

> Dossiê do cargo, no mesmo formato usado para Conselheiro/Dominatium/Dux Vecturium em
> `CARTA_INSTITUCIONAL.md` (Art. V). Companion de `docs/ELEICOES.md` (mecânica de
> candidatura/votação) e `docs/CARTA_INSTITUCIONAL.md` (texto institucional completo).

## Dossiê - Tribuno

| Campo | Resposta |
|---|---|
| Significado | Do latim *tribunus*: representante local, a instância de liderança mais próxima do dia a dia da comunidade. |
| Âmbito de atuação | Uma única Polis (centro populacional, pode abranger várias cidades — ver `docs/POLIS.md`) — nunca outra Polis, nunca o reino inteiro. |
| Objetivo | Autogoverno local do dia a dia: missões/eventos da Polis, mediação de conflitos internos, uso do que já foi concedido a ela, e engajamento comunitário — ver "Engajamento comunitário" abaixo. |
| Quem pode ocupar | Membro da própria Polis (`users/{uid}.polisId` igual ao da Polis), patente **Centurião ou superior**. |
| Como é eleito | Pelos Conselheiros do reino, não por voto direto dos membros da Polis — ver "Processo eleitoral" abaixo. |
| Duração do mandato | 1 ano, com renovação automática — ver "Duração do mandato" abaixo. |
| Como pode ser removido | Votação de destituição do Conselho, mesma maioria (>50%), disparável a qualquer momento por qualquer Conselheiro — ver "Processo de destituição" abaixo. |
| Pode renunciar | Sim, a qualquer momento, mediante comunicação formal ao Conselho — ver "Renúncia" abaixo. |
| Deveres | Prestação de contas semestral ao Conselho — ver "Deveres de prestação de contas" abaixo. |
| Quem pode supervisioná-lo | O Conselho Régio do próprio reino. |
| Quem ele pode nomear | Responsáveis operacionais locais, dentro da própria Polis (poder exclusivo — não precisa de aprovação do Conselho), incluindo o Senatus — grupo de especialistas opcional para ajudar as empresas locais a prosperar — ver `docs/ADMINISTRACAO_POLIS.md` Art. 2º §3º–§6º. |
| Quem ele pode remover | Ninguém formalmente — não tem poder de destituir Conselheiros nem outros Tribunos. |
| Poderes | Ver tabela "Poderes exclusivos vs. sujeitos a aprovação" abaixo. |
| Limitações | Não contraria regra global/régia; não cria/extingue reino; não altera XP/Dracmas globais; não mexe na estrutura régia; não declara independência da Polis; não interfere em outra Polis. |

## Elegibilidade

```
Neófito · Escudeiro · Armeiro · Veterano · Mestre de Armas · Desafiante Legionário · Oficial
────────────────────────────────────────────────────────────────────────────────────────────
Centurião ✓ · Comandante ✓ · Dom ✓ · Lorde ✓ · Senhor da Guerra ✓ · Suserano ✓ · Monarca ✓ · Kyrios ✓ · Invictus ✓ · Dominus ✓ · Renovek ✓ · Omni ✓
```

Centurião é propositalmente mais acessível que a cadeira de Conselheiro (Comandante) — a Polis é a
unidade de liderança mais local, então o degrau de entrada é mais baixo (Carta, Art. V). A
elegibilidade é verificada objetivamente contra a escala de patentes — nunca por autoavaliação.

## Processo eleitoral

1. **Abertura**: uma Polis sem Tribuno pode ter sua eleição aberta por **qualquer Conselheiro ou
   admin do reino** — não precisa ser Conselheiro *daquela Polis específica*, nem coordenar com
   ninguém antes.
2. **Notificação automática**: ao abrir, todo membro daquela Polis com tier ≥ Centurião recebe uma
   notificação convidando a se candidatar, e todos os Conselheiros votantes do reino são avisados
   que a eleição está aberta.
3. **Candidatura**: autocandidatura do próprio elegível, ou indicação por qualquer Conselheiro
   votante — ambas dentro da janela de 7 dias. A indicação por Conselheiro é a única via
   **extraordinária**: um Conselheiro pode indicar qualquer membro da Polis, mesmo abaixo de
   Centurião, contanto que justifique por escrito — a candidatura fica marcada como
   "extraordinária" pra qualquer votante ver o motivo antes de decidir o voto. Autocandidatura
   continua exigindo o tier mínimo sempre, sem exceção.
4. **1º turno**: cédula secreta entre os Conselheiros do reino. Vence quem tiver mais de 50% dos
   votos não-abstidos.
5. **2º turno** (se ninguém cruzar 50%): só entre os 2 mais votados (ou todos os empatados no
   corte), nova janela de 7 dias, vence quem tiver mais votos.
6. **Empate persistente**: sorteio público.
7. **Resultado**: a Polis passa a ter o vencedor como Tribuno, e todo mundo envolvido é notificado.

Mecânica completa (turnos, impedimento, sigilo de voto) em `docs/ELEICOES.md` — este documento foca
no papel em si, não no processo eleitoral em detalhe.

## Duração do mandato

O mandato dura um ano a partir da posse. Ao completar um ano, renova-se automaticamente por igual
período, sem necessidade de nova votação. A renovação só é interrompida se, antes ou no aniversário
do mandato, um Conselheiro disparar o mesmo processo de destituição descrito abaixo, desta vez
fundamentado em não-renovação — aplicam-se as mesmas regras de maioria, notificação e impedimento.

## Processo de destituição

Diferente da eleição (múltiplos candidatos, possível 2º turno), destituir é uma decisão binária —
**remover** ou **manter** — com roster de Conselheiros congelado, maioria decide, sem turnos nem
sorteio.

1. **Proposta**: qualquer Conselheiro do reino pode propor a destituição do Tribuno de uma Polis, a
   qualquer momento, **exigindo justificativa por escrito**.
2. **Notificação**: todos os Conselheiros votantes do reino são avisados (com o motivo), e o
   próprio Tribuno-alvo recebe uma notificação de que a votação foi aberta contra ele.
3. **Impedimento**: se o Tribuno-alvo também for Conselheiro (acúmulo permitido pelo Art. VIII),
   ele é excluído do roster votante — mesmo princípio do Art. IV ("nenhum Conselheiro vota sobre a
   própria exclusão").
4. **Votação**: cédula secreta, 3 opções — **Remover**, **Manter** ou **Abster-se** — janela de 7
   dias. Abstenção conta pro quórum, não pra maioria (Art. IV, aplicado por analogia).
5. **Resolução**: mais de 50% dos Conselheiros do roster votando "remover" decide a remoção assim
   que cruzado (não precisa esperar todo mundo votar); o mesmo vale pro lado "manter". Se ninguém
   cruzar 50% do roster inteiro, resolve no prazo (ou quando todos votarem) pelo lado com mais
   votos — empate exato mantém o Tribuno (status quo prevalece, mesmo princípio do Art. II).
6. **Efeito**: se removido, a Polis fica apta a uma nova eleição de vaga. Todo mundo envolvido é
   notificado do resultado, removido ou mantido.

## Renúncia

O Tribuno pode renunciar ao cargo a qualquer momento, mediante comunicação formal ao Conselho
Régio. A renúncia produz efeito imediato, independentemente de aprovação, e a Polis segue o
mesmo "Processo eleitoral" já descrito para preencher a vaga.

## Vacância por mudança de Polis

Elegibilidade ao cargo exige filiação à própria Polis (ver "Dossiê" acima). Mudar de Polis não é
falta disciplinar; é simples perda do requisito territorial, e o cargo vaga sem necessidade de
votação:

1. **Vacância automática** — no instante em que o Tribuno muda de Polis, ele deixa de satisfazer o
   requisito e perde o cargo na Polis de origem.
2. **Notificação obrigatória ao Conselho** — o Conselho Régio do reino é avisado
   imediatamente, com o motivo (mudança de Polis do titular), do mesmo jeito que já é notificado
   na abertura de eleição e na destituição (seções acima).
3. **Nova eleição** — a Polis segue o mesmo "Processo eleitoral" já descrito (abertura por
   qualquer Conselheiro ou admin do reino, candidatura, 1º/2º turno), sem prazo de carência.

Regra correspondente em `docs/CARTA_INSTITUCIONAL.md`, Art. V.

## Continuidade durante vacância

Enquanto a Polis estiver sem Tribuno — por destituição, não-renovação, renúncia ou vacância por
mudança de Polis — as responsabilidades do cargo, inclusive os poderes exclusivos, são exercidas
pelo Conselho Régio, até a posse do novo Tribuno. Toda missão local, solicitação pendente,
mediação em aberto e nomeação de responsável operacional já feita permanece vinculada à Polis, não
ao titular anterior — é assumida sem necessidade de revalidação, primeiro pelo Conselho durante a
vacância, depois pelo novo Tribuno ao tomar posse.

## Poderes exclusivos vs. sujeitos a aprovação do Conselho (Carta, Art. V)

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
| Acionar a Guarda Pretoriana | — | ⚠️ Aprovação² — ver `docs/GUARDA_PRETORIANA.md` |

Toda solicitação da coluna "Exige Conselho" deve ser respondida em até 7 dias corridos a partir da
abertura.

¹ **Recurso adicional e estrutura administrativa permanente:** se o prazo expirar sem que nenhum
Conselheiro tenha votado — abstenção total —, a solicitação é considerada aprovada
automaticamente — exceção deliberada ao princípio geral de que a inação favorece o status quo
(Carta, Art. II): aqui, favorece a autonomia operacional da Polis, porque o risco é baixo, escopado
à própria Polis e reversível.

O Tribuno não solicita a Guarda diretamente — o pedido é sempre dirigido ao Conselho Régio, que
aciona a Guarda se aprovar; o custo é pago pelo Conselho, em Dracmas do Pote Régio, nunca do
orçamento da Polis (`docs/GUARDA_PRETORIANA.md`).

² **Decisão que afeta outra Polis/o reino, e acionamento da Guarda Pretoriana:** a aprovação
automática por silêncio **não se aplica**. Se o prazo expirar sem votação, a solicitação permanece
pendente — aqui a inação segue o princípio geral do Art. II (status quo prevalece), porque a
decisão afeta terceiros que não a solicitaram ou aciona um time com acesso a sistemas sensíveis, e
exige decisão ativa do Conselho, não silêncio.

**O Tribuno não pode, em nenhuma hipótese:** contrariar regras globais ou régias; criar ou
extinguir reinos; alterar sistemas globais de XP ou Dracmas; modificar a estrutura régia;
declarar independência da própria Polis; ou interferir diretamente na administração de outra
Polis.

³ **Taxa de admissão:** ver seção "Taxa de admissão" abaixo — abrir qualquer uma das duas
instâncias marcadas exige pagamento prévio em Dracmas.

⁴ **Fomento local:** detalhe completo em `docs/ADMINISTRACAO_POLIS.md` Art. 11º — mesmas
ferramentas que o Conselho já exerce sobre o reino (`CARTA_INSTITUCIONAL.md` Art. III, "Dever de
fomento à prosperidade empresarial"), em escala de Polis. Exclusivo dentro do orçamento já
concedido; se exceder o saldo disponível, segue o mesmo caminho de "Solicitar recursos além do já
concedido" acima. O Tribuno com participação pessoal na empresa beneficiada se abstém, mesmo
impedimento do Art. IV da Carta. Nenhuma dessas ferramentas dá ao Tribuno poder sobre o líder
técnico do Projeto — plano de recuperação e substituição continuam exclusivos do Conselho Régio
(`docs/ADMINISTRACAO_REINO.md` Art. 7º §5º-§8º).

## Taxa de admissão

Duas instâncias desta tabela só são admitidas mediante pagamento prévio, em Dracmas, por quem abre
o pedido:

| Instância | Quem paga | Valor |
|---|---|---|
| Pedido de mediação de conflito interno, ao Tribuno | Membro que abre o caso | A definir pelo Conselho Régio |
| Solicitação de recursos além do já concedido, ao Conselho | Tribuno, da própria carteira (não do orçamento da Polis) | A definir pelo Conselho Régio |

A taxa é debitada no ato da abertura, não no julgamento, e **não é reembolsável** — permanece
devida mesmo que o pedido seja indeferido (`docs/DRACMAS.md`). Nenhum valor institucional foi
fixado ainda; até que o Conselho Régio o faça, as duas instâncias seguem sem custo, mesmo
tratamento já dado à taxa da CMT em `docs/MARKETPLACE.md`. Um membro sem saldo suficiente para a
taxa não pode abrir a instância — a suspensão automática por saldo negativo (`docs/DRACMAS.md`,
§4) não se aplica aqui, porque o débito só ocorre se o saldo já for suficiente para cobri-lo.

## Acúmulo com cadeira de Conselheiro

Um Conselheiro pode ser eleito Tribuno de uma Polis do mesmo reino e mantém as duas posições ao
mesmo tempo (Art. VIII) — não é um cargo exclusivo. A salvaguarda contra conflito de interesse é o
**impedimento**, não a exclusividade: esse Conselheiro-Tribuno é automaticamente excluído do
roster de votantes em qualquer eleição da própria Polis em que ele conste como candidato.

## Deveres de prestação de contas

O Tribuno presta contas ao Conselho Régio a cada seis meses, por meio de um relatório composto
a partir dos registros já obrigatórios de orçamento, missões locais, mediações e solicitações ao
Conselho — incluindo acionamentos da Guarda Pretoriana solicitados e seu resultado — da Polis
(`docs/ADMINISTRACAO_POLIS.md`), complementado, a critério do titular, por um resumo de contexto.
O relatório é público aos membros da própria Polis; os registros de mediação nele incluídos são
anonimizados, sem identificar as partes envolvidas. O conteúdo completo, com identificação,
permanece acessível ao Conselho Régio para fins de auditoria e às próprias partes envolvidas, em
caso de contestação.

## Engajamento comunitário

É dever do Tribuno promover o engajamento e a comunhão entre os membros da própria Polis — não
apenas administrar recursos, mas cultivar o relacionamento entre eles, prevenindo isolamento e
fragmentação dentro da comunidade local. Cumprido, entre outras formas, por atividades de
integração incluídas entre as missões/eventos locais, e medido pela taxa de participação de
membros ativos nelas — um dos cinco componentes do Índice de Prosperidade da Polis
(`docs/ADMINISTRACAO_POLIS.md`).

## Índice de Prosperidade da Polis (IPP)

Um índice único (0–100) mede e compara o desempenho das Polis do reino em tempo real: PIB per
capita da Polis, engajamento, crescimento de XP per capita, qualidade da mediação e pontualidade
da prestação de contas — todos normalizados por membro ativo, para Polis de tamanhos diferentes
serem comparáveis. O ranking fica numa página pública, acessível a qualquer membro a qualquer
momento — não depende de nenhuma publicação do Conselho. A Polis no topo ao final de cada semestre
recebe reconhecimento formal, sem nenhuma consequência automática negativa para as demais. Fórmula
completa e pesos em `docs/ADMINISTRACAO_POLIS.md`, Art. 9º.

## Contestação de mediação

Uma mediação de conflito interno conduzida pelo Tribuno pode ser contestada por qualquer parte
envolvida, pelo mesmo mecanismo de disputa já existente na plataforma. As demais decisões
exclusivas do Tribuno — uso de orçamento já concedido, missões e eventos locais — não são
individualmente contestáveis, por já estarem limitadas ao orçamento concedido pelo Conselho.

Uma mediação revertida por contestação, quando repetida, é sinalizada para auditoria do Conselho
Régio — mesmo mecanismo já previsto para o Dux Vecturium (Carta, Art. VI) e para a liderança de
projeto (`docs/XP.md` Art. 4º §3º).

## Registro de mandato

Todo mandato de Tribuno é registrado desde a posse até o fim — data, origem (eleição), motivo de
encerramento (destituição, não-renovação, vacância por mudança de Polis, ou renúncia) e relatórios
semestrais entregues — nos termos de `docs/REGISTRO_TRIBUNOS.md`, espelhando o mesmo tratamento já
dado ao mandato de Conselheiro (`docs/REGISTRO_CONSELHEIROS.md`).

