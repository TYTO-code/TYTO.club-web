---
name: evoluir-mapa
description: Como evoluir o Mapa das Pólis (/mapa-polis) — cartão da Pólis, pulsos de atividade, camadas de dados e versão pública — seguindo o conceito (credibilidade + utilidade, estética impressionante) e as regras de privacidade. Use ao adicionar qualquer funcionalidade ao mapa.
author: Dayvid Santana
created: 2026-10-10
---

# Evoluir o Mapa das Pólis

**Antes de tudo:** leia `docs/MAPA_DAS_POLIS.md` (conceito, fases, decisões, o que está em aberto) e
`.claude/rules/mapa-das-polis.md`. Se o que você vai fazer depende de uma pergunta em aberto (§4 do
documento), **pare e pergunte**.

## Ordem de trabalho (sempre)

1. **Encaixe no conceito.** A mudança dá *utilidade* (o membro age) ou *impressão* (alcance, rede viva)? Em
   qual fase do documento ela cai? Se for para o público, vale também a §5 (privacidade).
2. **Dado primeiro.** De onde vem o número? Real e agregado? Se precisa de coleção nova, regra do Firestore ou
   endpoint, desenhe isso antes da tela (e, para dado público, no servidor — `TYTO.club-API`).
3. **Função pura + teste** em `src/utils/` (agrupar, posicionar, escolher pulso, aplicar limite mínimo…).
4. **Componente.** `PolisGlobe.tsx` só desenha; estado de animação em refs; React só para seleção/painel.
5. **Verificar de verdade** com a skill `verificar-visual` (script de seed abaixo), em desktop **e** celular,
   olhando o screenshot: bonito, legível, sem cortar, sem rolagem horizontal.
6. **Atualizar o documento** (`docs/MAPA_DAS_POLIS.md`: fase, decisões, dados) e rodar o revisor
   `mapa-reviewer`.

## Receitas

### Cartão da Pólis (fase 1)
- O clique já seleciona (`selectedId`). Troque o selo flutuante por um **cartão** (painel lateral no desktop,
  folha inferior no celular) com: nome, país/cidade, membros, Tribuno (nome só se o resto do site já o expõe),
  projetos e missões locais (contagens reais), próximos eventos.
- Ações: "Falar com o Tribuno" e "Entrar nesta Pólis" levam a fluxos que **já existem** — não crie fluxo novo
  de filiação aqui; se faltar, pergunte.
- Dados vêm de hooks pequenos por Pólis (`usePolisCard(polisId)`), com contagens agregadas; nada de baixar
  perfis. Carregue sob demanda ao selecionar.

### Pulsos de atividade (fase 2)
- Um pulso é `{ lat, lng, tipo, em }` **sem nome nem horário exato** (§5). Quem emite o pulso é um evento
  público agregado vindo de um lugar só (decisão E antes de começar).
- Função pura `pulseStyle(tipo, idade)` → raio/opacidade (testada); o laço de desenho só aplica. Pulso expira
  sozinho; limite máximo simultâneo (ex.: 24) para não pesar.
- Sem atividade real, **não simule**. Sem pulsos, o mapa continua bonito com a pulsação base dos pontos.

### Camada de dados (fase 3)
- Camada = função pura `layerPoints(dados) → pontos` + legenda + liga/desliga acessível (botão com
  `aria-pressed`). Ex.: missões por região a partir de `targetCountries`.
- Cor por camada vinda do tema (violeta/ciano/esmeralda/rosa); âmbar fica das Pólis.

### Localização da Pólis (decisões A–C)
- Hoje: `lat`/`lng` opcionais no documento; senão centro do país. **Não** chute cidade a partir do nome.
- Para cadastrar localização, o formulário de criação de Pólis (Conselheiro) ganha campo de cidade/coordenadas
  — só depois da decisão A.

### Versão pública (fase 4)
- Rota pública sem login, **sem usar `users`/`polis` direto**: consome um endpoint agregado da API
  (`GET /api/public/mapa`) que já devolve só país/região, contagem e Pólis acima do limite mínimo (D).
- Teste do limite mínimo no servidor (função pura) — é a defesa de privacidade, não o filtro do navegador.
- Sem dado individual, sem horário exato, sem nomes. Revisar com `mapa-reviewer` e `security-review`.

## Verificação visual do mapa

```bash
bash .claude/skills/verificar-visual/scripts/iniciar.sh
node .claude/skills/evoluir-mapa/scripts/semear-polis.cjs          # 10 Pólis, 23 membros, 7 países
NODE_PATH=<onde está playwright-core> node .claude/skills/verificar-visual/scripts/capturar.cjs /mapa-polis --out DIR
bash .claude/skills/verificar-visual/scripts/parar.sh
```

O `capturar.cjs` entra com o usuário de teste e fotografa desktop e celular. Para clicar numa Pólis (a lista
ao lado é o jeito fácil: `aside li button`), escreva um script curto ao lado reaproveitando o login dele.

## Armadilhas já vistas

- O laço de desenho não pode depender de estado do React: use refs e atualize-os num `useEffect`.
- `pkill -f` pode matar o próprio shell; use os PID files do `iniciar.sh`/`parar.sh`.
- `geoContains` em malha de 50 m é lento (minutos); o gerador usa 110 m de propósito.
- Coordenada aproximada é aviso na tela ("perto do centro do país"), não segredo.
