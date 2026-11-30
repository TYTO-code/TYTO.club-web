# Bateria de tentativas de invasão — procedimento padrão da TYTO

Todo projeto da TYTO passa por esta bateria antes de ir para produção, sempre que mudar autenticação,
regras de acesso ou dinheiro (Dracmas/XP), antes de tornar um repositório público e, no mínimo, uma vez
por trimestre. É teste **defensivo**: atacamos só os nossos próprios sistemas, em cópia local.

Primeira execução (TYTO.club + TYTO.club-API, 17/11/2026): [`relatorios/2026-11-17-site-e-api.md`](relatorios/2026-11-17-site-e-api.md).

## 1. Regras de engajamento (não negociáveis)

1. **Alvo = cópia local.** Emuladores do Firebase (`--project demo-tyto`), API em `127.0.0.1`, banco
   descartável. Os scripts recusam alvo que não seja local.
2. **Produção ou sistema de terceiros só com autorização escrita do Dayvid**, dizendo alvo, horário e
   o que pode ser feito. Isso vale para Hostinger, Railway, Firebase de produção, ClickUp, Resend,
   GitHub e qualquer serviço que não seja nosso.
3. **Sem DoS.** Teste de rate limit é rajada pequena (dezenas de requisições), nunca carga.
4. **Nunca registrar segredo real** em relatório, issue, PR, log ou mensagem. A varredura mostra só os
   4 primeiros caracteres. Se achar um segredo real: revogue/troque primeiro, documente depois.
5. **Dado de teste é sintético** (`@teste.com`, CNPJ fictício, `example.com`).
6. **Achado crítico em produção** (ex.: dá para criar Dracmas): avise o Dayvid na hora, antes de
   terminar o relatório.

## 2. Gravidade

| Gravidade | Critério | Prazo sugerido |
|---|---|---|
| CRÍTICA | qualquer membro cria Dracmas/XP/cargo do nada, lê segredo, ou age como outra pessoa sem limite | antes do próximo deploy |
| ALTA | exige um cargo (Tribuno, Dux…) para abusar, ou vaza dado pessoal de outros membros | 1–2 semanas |
| MÉDIA | forja decisão/consentimento de outra pessoa, burla limite, phishing por dentro da plataforma | próximo ciclo |
| BAIXA | endurecimento (cabeçalho, mensagem de erro, CORS amplo) sem abuso direto demonstrado | quando tocar no código |
| INFO | público por desenho, mas vale saber (ex.: chave web do Firebase) | — |

Um achado só é "confirmado" quando um ataque automatizado o reproduz. Ponto levantado por revisão
estática sem ataque é "para revisar".

## 3. Parte genérica (qualquer repositório)

```bash
# no checkout do TYTO.club (onde mora o kit):
scripts/security/bateria/rodar-bateria.sh ../<repositório> [pasta de saída]
```

Faz, nesta ordem, e grava `resumo.md` + JSONs na pasta de saída:

| Etapa | Ferramenta | Observação |
|---|---|---|
| Segredos (arquivos + todo o histórico do git) | `varrer-segredos.mjs` (sem dependência) | segredo apagado num commit antigo continua público se o repositório abrir |
| Dependências vulneráveis | `npm audit` / `pip-audit` / Maven (manual) | separa produção de desenvolvimento |
| Revisão estática | `semgrep --config semgrep-tyto.yml` (regras locais, offline) | valor econômico vindo do cliente, `trust proxy`, eval, HTML cru, SQL montado, TLS desligado… |
| Regras do Firestore | grep de `allow … if true` | cada uma precisa de justificativa |

Pré-requisitos: Node 20+, git, `pip install semgrep pip-audit`. Se puder, rode também o `gitleaks`
(não estava disponível no ambiente da primeira execução).

## 4. Parte específica: ataques de autorização

Cada sistema tem o seu script de ataque, versionado no próprio repositório. Todo script segue o mesmo
formato: cada caso é um **ataque com o resultado esperado "barrado"**; sai com código 1 se algum
passar; grava JSON para o relatório.

### Categorias que todo script cobre

1. **Sem identidade**: toda rota/coleção protegida chamada sem token e com token lixo.
2. **Dado de outro membro (IDOR)**: ler/editar/apagar recurso de outra pessoa trocando o id.
3. **Burlar cargo**: rota de admin como membro; cargo autodeclarado no corpo (`admin: true`); se
   colocar como líder/Tribuno/Conselheiro escrevendo direto no banco.
4. **Forjar dinheiro/XP**: valores negativos, fracionários, string, enormes, `NaN`; gasto acima do
   saldo; corrida (N requisições paralelas); preço/recompensa vindo do cliente; cadeias (escrever no
   Firestore pelo cliente + chamar a API que confia no que foi escrito).
5. **Forjar decisão de outra pessoa**: consentimento, confirmação, voto ou resultado gravado por quem
   não é o dono da decisão.
6. **Injeção / entrada malformada**: `../` e `/` em id, `__proto__`, operador (`{$ne: null}`) no lugar
   de id, JSON quebrado, corpo grande, `javascript:` em link, SQL em campo de texto (repos com SQL).
7. **Rate limit e abuso**: limite existe? dá para burlar trocando `X-Forwarded-For`?
8. **Exposição/config**: CORS, cabeçalhos, rotas de saúde/métricas, mensagens de erro.

### Scripts existentes

| Sistema | Comando | Alvo |
|---|---|---|
| Regras do Firestore (site) | `firebase emulators:exec --only auth,firestore --project demo-tyto "node scripts/security/bateria/ataques-firestore.mjs"` | emulador |
| Regressão do laudo da Guarda Pretoriana | `… "node scripts/security/verificar-controle-acesso.mjs"` | emulador |
| TYTO.club-API | `scripts/security/rodar-ataques-api.sh ../TYTO.club` (no repositório da API) | API local + emulador |

`BATERIA_SO_NOVOS=1` faz o script do Firestore falhar só com ataque fora da lista de pendências já
conhecidas — use em CI enquanto as conhecidas não forem corrigidas, para não acostumar ninguém com
vermelho.

### Como estender a bateria a cada repositório

| Repositório | Superfície principal | O que atacar primeiro |
|---|---|---|
| Athena-Oracle-Bot | comandos do Discord, webhooks FastAPI, leitura do Firestore | comando de cargo por quem não tem o cargo; webhook sem assinatura; `discordId` de outra pessoa; o bot NÃO pode conceder XP/Dracmas/cargo (RN-021) |
| Mercurio | `mercurio_api` (X-Service-Key + X-Ator), Postgres, LGPD | chamar sem chave; `X-Ator` forjado; revelar contato além do limite diário; SQL em filtro; contato sem máscara na resposta |
| Elections-Services / notifications-service | Spring Boot com `X-Internal-Api-Key` | rota sem chave; `memberId` alheio (limite conhecido: a chave é transporte, não identidade); voto exposto antes de RESOLVIDA |
| tyto-discord-bridge | WebSocket + Firebase ID token + allowlist | conectar sem token, com UID fora da allowlist, origem estranha no WebSocket |
| TYTO-email / TYTO-duel | desligados (migrados para a API) | só a parte genérica (segredos no histórico) |
| TYTO.code, Obsidian, Agents-TYTO, TYTO-employer | site estático / docs / agentes | parte genérica; nos agentes, "propõe, não decide" (nenhuma skill grava valor institucional sem ProposalGate) |

Script novo: copie o formato de `ataques-api.mjs` (casos com gravidade, `esperado: barrado`, recusa de
alvo não local, JSON de saída) e acrescente a linha na tabela de scripts acima.

## 5. Revisão manual (o que script não pega)

- Onde mora a **fonte da verdade** de cada cargo e valor? Se for um documento que o próprio cliente
  pode criar, é forjável (foi assim que achamos o achado crítico da primeira execução).
- Toda conclusão/aprovação tem **alguém além do beneficiado** decidindo?
- Rotas públicas (sem login): o que elas consultam e o que devolvem?
- Jobs agendados e listeners: confiam em campo escrito pelo cliente?
- Segredos: só por variável de ambiente, nada em `.env` versionado, nada no bundle do site (`VITE_*`
  vai para o navegador — nunca coloque segredo ali).

## 6. Relatório e correção

1. Copie a estrutura do relatório da primeira execução: escopo e regras, o que foi testado, tabela de
   achados (id, gravidade, confirmado por, impacto, correção sugerida, trade-off), o que deu certo,
   limites da execução.
2. Abra o relatório em PR no repositório do sistema testado. Nada de segredo, e-mail pessoal nem dado
   real de membro.
3. Cada correção vem com o ataque correspondente virando **regressão** (o caso passa a esperar
   "barrado" e roda junto com os testes).
4. Pendência conhecida e aceita fica registrada em `docs/SEGURANCA_E_PRIVACIDADE.md` §6 com o motivo.
