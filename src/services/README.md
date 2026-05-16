# Documentação Técnica: Sistema de Economia e Missões

Este repositório contém a lógica de backend para gerenciamento de Dracmas (moeda virtual), aceitação de contratos e sistema de progressão de nível/XP utilizando Firebase Firestore.

---

## 📑 Sumário
1. [Economia (economy.ts)](#1-economia-economyts)
2. [Serviço de Missões - Aceite (missionService.ts)](#2-serviço-de-missões---aceite-missionservicets)
3. [Serviço de Missões - Conclusão (missionService.ts)](#3-serviço-de-missões---conclusão-missionservicets)

---

## 1. Economia (`economy.ts`)

Este arquivo gerencia a integridade financeira entre os usuários.

### `transferDrachmas`
Função responsável por mover valores entre duas contas de forma segura.

- **Transação Atômica:** Utiliza `runTransaction` para garantir que a operação seja "tudo ou nada". Se a internet cair ou o banco falhar no meio do processo, nenhum valor é retirado ou inserido.
- **Validação de Saldo:** Antes de realizar o desconto, o código verifica se o `fromId` possui Dracmas suficientes. Caso contrário, lança o erro `"Saldo insuficiente!"`.
- **Fluxo:** 1. Lê o saldo do remetente.
    2. Valida o montante.
    3. Subtrai do remetente.
    4. Adiciona ao destinatário (lendo o saldo atual dele dentro da transação).

---

## 2. Serviço de Missões - Aceite (`missionService.ts`)

Gerencia o início da jornada de um usuário em um contrato específico.

### `acceptMission`
Permite que um usuário "assine" um contrato de missão.

- **Guard Clauses (Cláusulas de Guarda):** O código começa verificando se `mission.id` e `userId` existem. Isso evita erros de execução (crash) por dados nulos.
- **Prevenção de Duplicidade:** Antes de adicionar, ele realiza uma `query` na coleção `user_missions` filtrando por `userId`, `missionId` e status `active`. Isso impede que o usuário aceite a mesma missão várias vezes simultaneamente.
- **Persistência:** Salva os dados da missão com um `serverTimestamp()`, garantindo que o horário de aceite seja baseado no relógio do Google, não no relógio do celular do usuário (que pode estar errado).

---

## 3. Serviço de Missões - Conclusão (`missionService.ts`)

Lida com a entrega das recompensas e o cálculo de evolução do membro.

### `completeContract`
Finaliza o contrato e atualiza o perfil do membro.

- **Cálculo de Tier (Patamar):** - O XP recebido é somado ao XP atual.
    - A função `getUserTier(newTotalXp)` é chamada para determinar o novo nível e o rótulo do Tier (ex: Bronze, Prata, etc).
    - `leveledUp`: O código detecta se o Tier mudou para retornar um alerta de "Subiu de Nível".
- **Atualização de Status:** Muda o documento da missão na coleção `user_missions` para `status: 'completed'`.
- **Uso de `increment()`:** No Firestore, a função `increment()` é a forma mais segura de adicionar valores numéricos, pois evita problemas de concorrência (quando dois processos tentam atualizar o mesmo número ao mesmo tempo).

---

## 🛠️ Detalhes Técnicos
- **Banco de Dados:** Firestore.
- **Linguagem:** TypeScript.
- **Segurança:** Todas as operações críticas de escrita que dependem de valores anteriores (saldo, XP) utilizam **Transações**.
