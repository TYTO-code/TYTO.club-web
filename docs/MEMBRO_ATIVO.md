# Membro Ativo — Regulamento

> Regulamento complementar a `CARTA_INSTITUCIONAL.md`, que define "membro ativo" — a base de
> cálculo de assentos (Art. III), peso de voto (Art. II), do limiar de Colônia
> (`docs/COLONIAS_E_METROPOLES.md`), do IPP (`docs/ADMINISTRACAO_POLIS.md`) e do IPR
> (`docs/ADMINISTRACAO_REINO.md`). Nenhum desses documentos definia o termo com precisão antes
> deste Regulamento.

## Artigo 1 — Definição

**§1º.** Membro ativo é todo membro cadastrado na plataforma cuja conta não está suspensa.

**§2º.** A própria mecânica econômica da TYTO garante isso na prática, sem precisar de um
critério de inatividade separado: a mensalidade em Dracmas (`docs/DRACMAS.md`) já filtra
naturalmente quem para de participar — sem saldo suficiente para pagar a taxa mensal, a conta é
suspensa automaticamente. Um membro que se engaja o bastante para manter o saldo positivo é, por
definição, ativo.

## Artigo 2 — Comunidade não é Membro

Uma conta de Comunidade (`docs/COMUNIDADE_E_CLUBE.md` Art. 1º) tem cadastro na plataforma e saldo de
Dracmas, mas não é "membro" para efeito deste Regulamento nem de nenhuma fórmula que dele dependa
(Art. 5º) — só a filiação plena ao Clube satisfaz o Art. 1º §1º acima.

## Artigo 3 — Suspensão remove da contagem

**§1º.** No instante em que uma conta é suspensa (`docs/DRACMAS.md` §4 — saldo negativo, incluindo
não pagamento da mensalidade), o membro deixa de contar como ativo em toda fórmula institucional
que dependa desse número — a mudança é imediata, não espera o próximo ciclo de recálculo.

**§2º.** A reversão da suspensão (saldo regularizado) devolve o membro à contagem de ativos
imediatamente.

## Artigo 4 — Exclusão definitiva

**§1º.** Se a suspensão não for regularizada em 90 dias, o membro é excluído definitivamente da
plataforma — mesmo prazo já usado pelo Regimento Interno §6.1 para arquivamento de membros de
nível de entrada, generalizado aqui para qualquer patente.

**§2º.** O XP, o histórico e as conquistas do membro excluído permanecem registrados — XP é
irrevogável (`docs/XP.md` Art. 1º) mesmo quando a participação ativa termina. Exclusão encerra
participação, nunca apaga mérito já registrado.

## Artigo 5 — Onde esta contagem é usada

| Fórmula | Onde |
|---|---|
| `assentos(reino) = ⌈membros_ativos÷10⌉` | `CARTA_INSTITUCIONAL.md` Art. III |
| `peso(reino) = √(membros_ativos + membros_ativos_de_colônias)` | `CARTA_INSTITUCIONAL.md` Art. II |
| Limiar de 10 membros para saída de Colônia | `docs/COLONIAS_E_METROPOLES.md` Art. 4º §1º |
| Sub-índices per capita do IPP | `docs/ADMINISTRACAO_POLIS.md` Art. 9º |
| Agregação do IPR | `docs/ADMINISTRACAO_REINO.md` Art. 8º |

Todas essas fórmulas usam o mesmo número — nenhuma delas define "ativo" à sua própria maneira.
