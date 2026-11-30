---
description: A escala de patentes (XP) tem uma regra única e quatro cópias — mude todas juntas
paths:
  - "src/constants/tiers*.ts"
  - "docs/XP.md"
  - "src/pages/Hierarquia*.tsx"
  - "src/config/locales.ts"
---

Você está mexendo na **escala de patentes**. Ela vive em quatro lugares e **nunca pode divergir**
(já divergiu uma vez: o backend gravava nomes que o site não conhecia):

| Cópia | Onde |
|---|---|
| Documento (fonte da regra) | `TYTO.club/docs/XP.md` Art. 2º |
| Site | `TYTO.club/src/constants/tiers.ts` — `TIER_BASE_XP`, `TIER_MULTIPLIER` |
| Backend | `TYTO.club-API/src/constants/tiers.ts` — as mesmas constantes |
| Bot Atena | `Athena-Oracle-Bot/src/oraculo/domain/hierarchy.py` — `XP_BASE`, `XP_MULTIPLICADOR` |
| Elegibilidade | `Elections-Services/.../MembroDocumentRules.java` — só nomes e ordem (`PATENTES`) |
| App mobile | `TYTO.mobile/lib/core/tiers.dart` — `tierBaseXp`, `tierMultiplier`, `tierLabels` |

**A regra:** Neófito começa em 0 XP; Escudeiro exige 400; cada patamar seguinte exige exatamente
4× o anterior — `minXp(n) = 400 × 4^(n−2)`, n ≥ 2. Nunca escreva um limiar como número solto: derive
da constante-base.

| # | Patente | XP mínimo |
|---|---|---:|
| 1 | Neófito | 0 |
| 2 | Escudeiro | 400 |
| 3 | Armeiro | 1.600 |
| 4 | Veterano | 6.400 |
| 5 | Mestre de Armas | 25.600 |
| 6 | Desafiante Legionário | 102.400 |
| 7 | Oficial | 409.600 |
| 8 | Centurião | 1.638.400 |
| 9 | Comandante | 6.553.600 |
| 10 | Dom | 26.214.400 |
| 11 | Lorde | 104.857.600 |
| 12 | Senhor da Guerra | 419.430.400 |
| 13 | Suserano | 1.677.721.600 |
| 14 | Monarca | 6.710.886.400 |
| 15 | Kyrios | 26.843.545.600 |
| 16 | Invictus | 107.374.182.400 |
| 17 | Dominus | 429.496.729.600 |
| 18 | Renovek | 1.717.986.918.400 |
| 19 | Omni | 6.871.947.673.600 |

**Nome oficial** é o da tabela. Apelidos antigos (`Iniciante`→Neófito, `Desafiante`→Desafiante
Legionário, `Comandante de Linha`→Comandante, `Elite`→Dom, `Barão`→Lorde, `Dominador`→Kyrios) só
existem para ler dados antigos; nunca os grave.

**Irrevogável (`XP.md` Art. 1º §3º):** a patente de um membro é a *maior* entre a do XP e a já
registrada. Mudar a escala vale só dali em diante e **nunca rebaixa ninguém** — não crie caminho que
grave uma patente menor que a registrada, nem que desconte XP.

**Nesta cópia (site):** `src/constants/tiers.ts` é a fonte única no front — `TIER_BASE_XP`, `TIER_MULTIPLIER`, `tierMinXp`; o resto (`CLAN_TIERS`, `getUserTier`, página de hierarquia) deriva dela. O teste `tiers.docs.test.ts` compara a tabela de `docs/XP.md` com `CLAN_TIERS`: se ele falha, os dois lados divergiram. Os textos de cada patente ficam em `locales.ts` (`hierarchyData.ranks.<id>`).

**Conferência automática:** `node scripts/checar-patentes.mjs` (com os repositórios lado a lado) compara
`docs/XP.md` com a API, o bot Atena, o Elections-Services, o app mobile (`tiers.dart`) e as listas de elegibilidade do `firestore.rules`
(Veterano+, Tribuno, Conselho). Rode antes de publicar qualquer cópia. `src/constants/tiers.coerencia.test.ts`
barra uma "segunda escala" escondida no site (já houve: `registry.ts` e `roles.ts`). Telas que listam patentes
usam `CLAN_TIERS` — nunca uma lista própria. Nas regras do Firestore, uma lista "N ou acima" tem de incluir
**todos** os patamares acima de N (já faltavam Mestre de Armas, Desafiante Legionário e de Senhor da Guerra para cima).

**Para mudar a escala** (nova base, novo título, nova ordem): altere as cópias acima **na mesma
mudança**, atualize `docs/XP.md` e os testes que fixam os valores, e planeje a migração dos dados já
gravados (`TYTO.club-API`: `npm run migrar-patentes`, que simula por padrão). A nova escala também
exige ratificação do Dominatium.
