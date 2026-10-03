# Temas Sazonais e de Eventos — Guia

Sistema de temas visuais complementares que ficam ativos sozinhos: um pela estação do ano (sempre
ligado) e outros pelos eventos da comunidade (Torneio de Cibersegurança, Hackathon, e o que for
registrado no futuro) enquanto durarem. Não muda nenhuma regra institucional — é só visual.

## Visão geral

Duas camadas independentes, ambas aplicadas em toda página automaticamente via
`src/components/SeasonEventOverlay.tsx` (montado uma vez em `App.tsx`, acima de todas as rotas):

1. **Estação do ano** — sempre uma ativa. Calculada pela data de hoje, Hemisfério Sul fixo
   (decisão de produto: a maioria dos membros está no Brasil). Verão Dez-Fev, Outono Mar-Mai,
   Inverno Jun-Ago, Primavera Set-Nov. Dentro do app (toda página logada), Verão/Outono/Primavera
   usam uma textura leve em CSS puro (`.season-particles`); Inverno não tem partícula própria
   nesse overlay, só um tom frio de fundo — a neve de verdade é o `SnowEffect.tsx` que já existia
   no projeto (canvas, com física de queda), e ele **não** faz parte desse overlay global: fica só
   nas páginas de fora, que não pedem login (`Login.tsx`, `Hierarquia.tsx`) e na página do Mercado
   (`Marketplace.jsx`), onde é renderizado direto, sem depender da estação.
2. **Eventos da comunidade** — zero ou mais ativos ao mesmo tempo, cada um com data de início e
   fim. Enquanto um evento está no período, o tema visual ligado ao **tipo** dele entra no ar.

Nenhuma das duas exige recarregar a página ou logar de novo — o overlay escuta o Firestore em
tempo real.

## Pra quem só usa o site

Nada a fazer. A estação muda sozinha; se houver um evento ativo relevante pro seu país/Polis, o
tema aparece e some sozinho, e um selo discreto no canto inferior direito mostra o nome do(s)
evento(s) ativo(s).

## Pra Tribuno, Conselheiro e Rex — criar um evento

Cada um cria eventos no próprio escopo, num painel "Evento da Polis" / "Evento Nacional" / "Evento
Global" já no respectivo painel:

| Quem | Onde | Escopo | Visível pra |
|---|---|---|---|
| Tribuno | Painel do Tribuno (`/tribuno`) | Polis | Membros da própria Polis |
| Conselheiro | Painel do Conselheiro (`/conselho`) | Nacional (reino) | Membros do próprio país |
| Qualquer Rex | Central do Rex (`/dominatium`) | Global | Todo mundo, qualquer país |

O formulário pede: **tipo** (lista dos tipos já cadastrados, ver abaixo), **nome**, **data de
início** e **data de fim**. Depois de salvo, o evento aparece na lista do mesmo painel — e o tema
entra no ar sozinho quando a data de início chegar, e sai sozinho quando a data de fim passar.

Datas em aberto não podem ser editadas nem apagadas por enquanto (v1) — só nome e datas podem ser
corrigidos depois de criado (peça pra um admin, ou crie de novo se errou o tipo/escopo).

## Pra quem mantém o código — adicionar um tipo de evento novo

Hoje só existem dois tipos: `torneio_ciberseguranca` e `hackathon`. Pra adicionar um tipo novo
(ex.: "Maratona de Estudos", "Semana da Segurança"), são só 3 passos, sem mexer em nenhum
formulário nem componente:

**1. Crie o arquivo SCSS do tema**, em `src/styles/events/_seu-tipo.scss`:

```scss
// Efeito decorativo em tela cheia (a div renderizada pelo SeasonEventOverlay.tsx)
.event-overlay.theme-event-seu-tipo {
  background: radial-gradient(circle at 50% 50%, rgba(34, 211, 238, 0.08), transparent 50%);
}

// Opcional: vinheta/glow no body inteiro
body.theme-event-seu-tipo::before {
  content: '';
  position: fixed;
  inset: 0;
  box-shadow: inset 0 0 100px rgba(34, 211, 238, 0.07);
  pointer-events: none;
  z-index: 39;
}
```

Os dois arquivos já existentes (`_torneio-ciberseguranca.scss`, `_hackathon.scss`) são bons
exemplos pra copiar e adaptar. Você pode usar qualquer CSS/SCSS válido aqui — gradientes, animação
via `@keyframes`, o que quiser. A única regra é escopar tudo em `.theme-event-seu-tipo` (a classe
some sozinha quando o evento acaba, então nada vaza pra fora do período).

**2. Registre o arquivo em `src/styles/events/index.scss`:**

```scss
@use 'shared';
@use 'torneio-ciberseguranca';
@use 'hackathon';
@use 'seu-tipo'; // ← adicionar esta linha
```

**3. Conecte o tipo em `src/styles/events/registry.ts`:**

```ts
export const EVENT_THEME_REGISTRY: EventThemeDef[] = [
  { key: 'torneio_ciberseguranca', label: 'Torneio de Cibersegurança', className: 'theme-event-torneio-ciberseguranca' },
  { key: 'hackathon', label: 'Hackathon', className: 'theme-event-hackathon' },
  { key: 'seu_tipo', label: 'Seu Tipo de Evento', className: 'theme-event-seu-tipo' }, // ← adicionar esta linha
];
```

- `key`: o valor salvo no Firestore quando alguém escolhe esse tipo no formulário. Depois de
  usado por um evento real, não renomear (o evento antigo ficaria com uma chave órfã).
- `label`: o nome mostrado no dropdown do formulário.
- `className`: precisa bater exatamente com a classe usada no `.scss` do passo 1.

Pronto — o tipo novo já aparece no dropdown de Tribuno/Conselheiro/Rex automaticamente, sem
precisar tocar em `CommunityEventPanel.tsx` nem em nenhuma página.

## Adicionar uma estação nova (não deveria precisar, mas caso mude o calendário)

O mesmo padrão modular vale pras 4 estações em `src/styles/seasons/` (`_verao.scss`, `_outono.scss`,
`_inverno.scss`, `_primavera.scss` + `index.scss`), mas a lista de estações é fixa em
`src/utils/season.ts` (`SEASON_BY_MONTH`) — mudar isso é uma decisão de produto, não só estilo.

## Mapa de arquivos

| Arquivo | O que é |
|---|---|
| `src/types/communityEvent.ts` | Tipo `CommunityEvent` — nome, tipo, escopo, país/Polis, datas |
| `src/services/communityEventService.ts` | Criar/listar eventos no Firestore (`community_events`) |
| `src/utils/season.ts` | Calcula a estação atual a partir da data; imagem de fundo do login |
| `src/hooks/useSeasonTheme.ts` | Aplica a classe da estação no `<body>` |
| `src/hooks/useActiveCommunityEvents.ts` | Busca eventos ativos agora, relevantes pro usuário |
| `src/components/SeasonEventOverlay.tsx` | Camada visual global — monta tudo, uma vez, em `App.tsx` |
| `src/components/CommunityEventPanel.tsx` | Formulário + lista, reusado nos 3 escopos |
| `src/styles/seasons/` | Um `.scss` por estação + `index.scss` que junta todos |
| `src/styles/events/registry.ts` | **O ponto de conexão** entre tipo de evento e SCSS |
| `src/styles/events/` (`.scss`) | Um `.scss` por tipo de evento + `index.scss` que junta todos |
| `firestore.rules` (`community_events`) | Quem pode criar em cada escopo (Polis/Nacional/Global) |

## Quem pode criar o quê (regra do Firestore, não só a tela)

- **Polis**: o Tribuno da própria Polis, ou admin.
- **Nacional**: qualquer admin (todo Conselheiro já é admin nesta plataforma, por design).
- **Global**: qualquer Rex em exercício, de qualquer país (decisão explícita do dono do produto —
  não existe hoje um corpo institucional "dono" de evento global na Carta).

Mesmo que alguém edite a tela pra tentar criar um evento fora do próprio escopo, a regra do
Firestore recusa a escrita — a tela só reflete o que já é permitido de verdade.

## Limitações conhecidas (v1)

- Sem exclusão de evento — só nome e datas podem ser corrigidos depois de criado.
- Sem overlap resolvido visualmente: se dois eventos do mesmo tipo estiverem ativos ao mesmo tempo,
  os dois selos aparecem, mas o CSS do tema só é aplicado uma vez (classes CSS não empilham).
- Estação sempre Hemisfério Sul — não varia por país do membro.
- Outono e Primavera ainda não têm imagem de fundo própria na tela de login (usam a imagem da
  estação vizinha mais próxima até existir arte dedicada — ver comentário em `season.ts`).
