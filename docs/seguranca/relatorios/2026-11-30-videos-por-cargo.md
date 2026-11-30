# Bateria de invasão — vídeos por cargo (30/11/2026)

Alvo: só cópia local (emuladores Auth/Firestore `demo-*`, app Express da API rodando local). Nada em produção.

## Antes

`explainer_videos` era lida direto pelo navegador por qualquer membro logado (`allow read: if isAuthenticated()`).
Não havia público por vídeo: esconder na tela não teria protegido o link.

## Depois

- Lista, cadastro, edição e remoção só por `GET/POST/PATCH/DELETE /api/videos` (TYTO.club-API), com cargo relido
  a cada pedido (`users/{uid}` + `polis.tribunoUid`). Regra pura e testada em `src/domain/roleVideos.ts` da API.
- `role_videos` e `explainer_videos`: `allow read, write: if false` no cliente. Vídeo antigo que ganha público
  restrito sai de `explainer_videos` no mesmo lote.

## Ataques e resultado

API (`npm run e2e:videos-bateria`, 86 verificações, todas barradas/corretas):
matriz completa membro / Tribuno / Tribuno falso (flag no perfil) / Conselheiro / Rex / admin / suspenso × público
(conferindo o id **e** o link no corpo cru da resposta); cadastro sem cargo mandando `conselheiro/admin/role` no
corpo; sem token e token inválido; público inventado, em array, `javascript:`, `http:`, outro domínio, título
gigante; `createdByUid` forjado no POST e no PATCH; editar/apagar vídeo fora do alcance (404, não revela);
Tribuno mudando público (403); id com caminho; documento com público estragado (só admin vê); ex-Tribuno perde o
acesso na hora; vídeo antigo vira restrito e some da coleção legível.

Regras (`scripts/security/bateria/ataques-firestore.mjs`): ler `role_videos`, ler `explainer_videos` e
Conselheiro gravar em `explainer_videos` — os três barrados (403). Os demais "VULNERAVEL" da bateria são
pendências anteriores, fora deste escopo.

## Limite conhecido

O vídeo é do YouTube/Vimeo: quem tem acesso pode repassar o link. Vídeo restrito deve ser "Não listado"
(nunca "Público"). Proteção total exigiria hospedar o arquivo com link assinado (Storage), fora do escopo.

## Pendente

Publicar `firestore.rules` (Dayvid). Até lá, `explainer_videos` continua legível pelo cliente — só contém vídeos
de público "Todos" (os que viram restritos saem de lá).
