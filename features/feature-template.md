---
# id : horodatage AAAAMMDDHHMMSSmmm QUOTÉ (17 chiffres > MAX_SAFE_INTEGER) posé par `add` (scripts/mint-id.sh) — nom <id>_<slug>.md
id: "0000"
title: <titre court et parlant>
type: feature # feature | bug | refactor | chore
priority: P2 # P0 | P1 | P2 | P3
product: # obligatoire dans un monorepo — sinon omettre
milestone: # optionnel — jalon d'ordre (ADR-0017 A16), valeur libre propre au projet
version: # optionnel — release ciblée, ex. "v1.1.0" (distincte du milestone)
labels: # optionnel — thèmes, en ligne : [a, b]
status: idea # idea | ready | shipped | superseded | merged | split
pr: # ex. "#123" quand une PR existe
evidence: # before-after | auto | none — preuve d'écran avant/après en PR (règle development/pr-before-after-media) ; vide = auto
created: <YYYY-MM-DD>
---

# <id> — <titre>

**En clair.** <L'essentiel en ≤ 3 phrases, AVANT le détail : symptôme vécu → proposition en
mots simples → effet concret pour le lecteur. Sans jargon interne. Règle
`human-facing-lisibility` — cette fiche EST le document ; le corps de PR en sera le **rendu**
(ADR-0029), donc écris-la pour être lue telle quelle.>

**Si tu arrives frais.** <1–2 lignes : le vocabulaire projet minimal pour lire cette fiche sans
contexte — ce qu'est le composant/produit concerné et le(s) terme(s)-clé(s). Retire cette ligne si
la fiche n'introduit aucun terme spécifique.>

## Contexte / Problème

<Ce qui ne va pas ou ce qu'on veut, et pourquoi ça compte. Pour un bug : symptôme
observé + reproduction.>

## Proposition

<L'approche envisagée. POC d'abord, polish ensuite.>

## Critères d'acceptation

<Ce qui doit être VRAI pour accepter — le RÉSULTAT observable, **pas** la commande qui le prouve
(ça, c'est « Comment vérifier »). Une case cochée = **prouvé**, idéalement par un panel/reviewer
qui a rejoué « Comment vérifier » — jamais auto-déclaré.>

- [ ] <état observable et vérifiable>
- [ ] <…>

**Mesure de suivi** *(optionnel)* — ce qui ne se prouve qu'APRÈS le merge : un merge fait depuis
l'UI, un effet sur les sessions ou les lots suivants. Ça ne se coche pas à la PR, puisque le ship
range la fiche avant le merge (ADR-0049, règle `development/acceptance-criteria-before-merge`).
Supprime ce bloc s'il est vide.

- <effet à relever après la livraison, et sur combien de PR / sessions>

## Comment vérifier

<La PROCÉDURE qui prouve les critères ci-dessus — **pas une recopie** des critères. Des commandes
littérales rejouables depuis un clone frais, OU des preuves agent (screenshots / before-after)
pointant vers des scripts npm / BDD **existants**. C'est ce qu'un tiers (ou un panel adverse)
**rejoue pour cocher** les critères. Rendu **tel quel** en corps de PR (ADR-0029) — ne pas le
réécrire côté PR. Ne recopier ni le Gherkin ni les critères : orienter et lier.>

```bash
# ex. pnpm --dir <pkg> test -- <chemin pertinent>
```

## Données affichées et leur source

<CONDITIONNEL : réservé aux fiches qui touchent un écran. Retire toute la section sinon. Une ligne
par donnée que l'écran montre. Mets la commande et le champ que la méthode publie, par exemple
`ezk board show --json` → `sprints[].livrees[].titre`. Bannis la donnée « qu'on trouvera plus
tard » : un écran n'invente rien, il affiche ce qui est publié. Une ligne « à publier » nomme une
dépendance ; une ligne « retiré » dit que la donnée sort de l'écran. Ces lignes se signalent dans la
fiche et ne bloquent pas son passage à « prête ».>

| donnée affichée | commande et champ publiés | statut (publié / à publier / retiré) |
|---|---|---|
| <ce que l'écran montre> | <`ezk … --json` → `chemin.du[].champ`> | <publié / à publier / retiré> |

## Glossaire

<CONDITIONNEL : obligatoire si la fiche emploie du jargon interne, un sigle ou un terme inventé
(règle `human-facing-lisibility` : le jargon ne porte jamais le sens hors glossaire). Retire toute
la section si la fiche n'emploie aucun jargon. Une entrée par terme, définie une fois.>

- `<terme>` — <définition en clair, une phrase>

## Notes / décisions

<Hypothèses, risques, liens (ADR, PR, issues).>
