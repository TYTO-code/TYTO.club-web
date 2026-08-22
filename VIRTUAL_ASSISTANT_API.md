# Virtual Assistant API — Especificação

## Status

**Este documento descreve um backend que ainda não existe neste repositório.** O app removeu o `server/` Express original em `4ec6c6a` (ver `CLAUDE.md`), e os serviços REST existentes (`economyService.ts`, `projectService.ts`, `userService.ts`, `missionService.ts`) já assumem um backend externo rodando em `VITE_API_URL`. O módulo de Assistente Virtual segue a mesma premissa: o cliente (`src/services/virtualAssistantService.ts`) grava tudo diretamente no Firestore, na collection `virtual_assistants/{uid}` (ver `src/types/virtualAssistant.ts`), e este documento especifica os endpoints que um backend futuro precisaria implementar para tornar essa integração real — isto é, para que um assistente virtual externo consiga de fato ler dados da TYTO e ser notificado por eventos, em vez de a "chave de API" ser apenas um valor client-side sem validação de servidor.

## Modelo de dados (Firestore, já implementado)

`virtual_assistants/{uid}` (uma doc por membro, `uid` = dono):

| Campo | Tipo | Descrição |
|---|---|---|
| `ownerUid` | string | Igual ao id do documento; usado nas regras de segurança. |
| `name` | string | Nome do assistente. |
| `imageUrl` | string? | URL da imagem do assistente. |
| `provider` | string? | Texto livre (ex: "OpenAI", "Custom"). |
| `description` | string? | Descrição/personalidade. |
| `status` | `'disconnected' \| 'pending' \| 'connected' \| 'error'` | Só um backend real pode legitimamente promover para `connected`/`error` (ver `POST /webhook-test`); hoje o cliente só usa `pending`/`disconnected`. |
| `scopes` | string[] | Subconjunto de `profile:read`, `missions:read`, `economy:read`, `notifications:read`. |
| `apiKeyId` | string? | `tyto_asst_<uuid>` gerado no cliente. **Placeholder — não validado por nenhum servidor hoje.** |
| `apiKeyLastFour` | string? | Últimos 4 caracteres, para exibição sem reexpor a chave completa. |
| `apiKeyGeneratedAt` / `apiKeyRotatedAt` | Timestamp | Auditoria de emissão/rotação. |
| `webhookUrl` | string? | Endpoint do assistente para receber eventos da TYTO. |

Regras de acesso (`firestore.rules`): leitura restrita ao próprio dono (`request.auth.uid == uid`) ou a um admin (`isAdmin()`) — diferente de `users/{uid}`, que é legível por qualquer membro autenticado, exatamente para não vazar `apiKeyId`/`webhookUrl`.

## Esquema de autenticação (proposto)

O assistente externo autentica cada chamada com:

```
Authorization: Bearer tyto_asst_<uuid>
```

O backend resolveria o dono da chave com uma consulta (via `firebase-admin`, já presente como dependência não usada em `package.json`):

```
virtual_assistants.where('apiKeyId', '==', <bearer_token>).limit(1)
```

e validaria `status !== 'disconnected'` antes de processar a requisição. Cada endpoint abaixo também checa se o `scopes[]` do documento contém a permissão exigida — sem ela, `403 Forbidden`.

## Endpoints propostos

### `GET /api/assistant/me`
Sem escopo exigido (só a chave precisa ser válida). Retorna o "eco" do que o assistente sabe sobre si mesmo.

```json
{
  "name": "Athena",
  "status": "connected",
  "scopes": ["profile:read", "missions:read"]
}
```

### `GET /api/assistant/profile` — requer `profile:read`
```json
{
  "name": "Dayvid Santana",
  "tier": "Dominador",
  "xp": 15230,
  "rank": "Dominador"
}
```

### `GET /api/assistant/missions` — requer `missions:read`
```json
{
  "missions": [
    { "id": "m1", "title": "Revisar PR #42", "status": "in_progress", "reward": 50 }
  ]
}
```

### `GET /api/assistant/economy` — requer `economy:read`
```json
{
  "dracmas": 1240,
  "recentTransactions": [
    { "id": "t1", "type": "credit", "amount": 50, "reason": "Missão concluída", "date": "2026-08-20T12:00:00Z" }
  ]
}
```

### `GET /api/assistant/notifications` — requer `notifications:read`
```json
{
  "notifications": [
    { "id": "n1", "message": "Você foi promovido a Dominador.", "read": false }
  ]
}
```

### `POST /api/assistant/webhook-test`
Autenticado como o **membro** (Firebase ID token, não a chave do assistente) — dispara um POST assinado para o `webhookUrl` salvo e, com base na resposta, atualiza `status` para `connected` (2xx) ou `error` (qualquer outra coisa). É o único mecanismo pelo qual `status` deixa de ser um valor "esperançoso" definido pelo cliente e passa a refletir uma conexão real.

Payload enviado ao `webhookUrl` do assistente:
```json
{ "event": "tyto.webhook_test", "ownerUid": "<uid>", "timestamp": "2026-08-22T10:00:00Z" }
```

### `POST /api/assistant/revoke`
Autenticado como o membro; espelha `regenerateApiKey()` do cliente — existe aqui por completude de documentação, mesmo hoje sendo uma escrita pura no Firestore feita pelo próprio app.

## Mapeamento campo → comportamento

| Campo Firestore | Papel no backend futuro |
|---|---|
| `apiKeyId` | Credencial Bearer para todas as chamadas `GET /api/assistant/*`. |
| `scopes` | Autorização por endpoint (`403` se ausente). |
| `webhookUrl` | Alvo de `POST /api/assistant/webhook-test` e de eventos assíncronos (ex: XP ganho, missão concluída). |
| `status` | Somente o backend deveria poder setar `connected`/`error`; o cliente hoje só usa `pending`/`disconnected`. |

## Notas (não implementadas)

- **Rate limiting**: recomenda-se limitar por `apiKeyId`, não por IP, já que assistentes rodam em infraestrutura de terceiros.
- **Revogação**: `disconnectAssistant()`/`deleteAssistant()` no cliente já cobrem o caso "o membro desliga a chave"; um backend real também precisaria invalidar tokens em cache/CDN se algum existir.
- **Escopos futuros**: o enum `AssistantScope` (`src/types/virtualAssistant.ts`) foi desenhado para crescer (ex: `projects:read`, `activity:write`) sem quebrar documentos existentes — `scopes` é sempre lido como lista, nunca como flags fixas.
