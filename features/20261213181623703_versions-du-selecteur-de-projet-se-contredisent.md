---
id: "20261213181623703"
title: "Mission control : les versions du sélecteur de projet se contredisent"
type: bug
priority: P1
product: cop1
milestone: board
version:
labels: [theme:mission-control, versions]
status: idea
pr:
evidence: before-after
created: 2026-12-13
---

# 20261213181623703 — Mission control : les versions du sélecteur de projet se contredisent

**En clair.** En haut de mission control, deux numéros de version s'affichent côte à côte. Ils ne
disent pas la même chose, et rien ne l'indique : samplerz montre `v1.0.0` dans le bouton et
`v0.9.5` juste à côté. Pour vectorz, le bouton et la carte « Choisir un projet » montrent « – » au
lieu d'une version. On veut que chaque numéro dise ce qu'il est, et qu'un projet ne paraisse jamais
« sans version ».

**Si tu arrives frais.** Mission control est l'écran web de la méthode (`products/cop1`). Le
**sélecteur de projet** est le bouton en haut à gauche ; il ouvre la fenêtre « Choisir un projet ».
Une **version en préparation** est un lot de fiches pas encore étiqueté. Une **étiquette** est le
tag git `vX.Y.Z` posé quand la version est coupée.

## Contexte / Problème

Constaté par le PO le 2026-12-13, captures à l'appui :

1. **vectorz** : bouton `vectorz –`, pastille `v0.23.0` à côté.
2. **Fenêtre « Choisir un projet »** : la carte vectorz affiche `–` ; samplerz affiche `v1.0.0` ;
   muti affiche `v1.8.0`.
3. **samplerz** : bouton `samplerz v1.0.0`, pastille `v0.9.5` à côté.

**Cause, lue dans le code.** Les trois endroits lisent deux sources différentes :

```
bouton du projet      ─┐
carte du sélecteur    ─┴─> versions.current.ver   = la version EN PRÉPARATION (ou « – » s'il n'y en a pas)
pastille à côté       ───> latestTaggedVersion()  = la DERNIÈRE version ÉTIQUETÉE
```

- samplerz prépare `v1.0.0` et a étiqueté `v0.9.5` en dernier : les deux numéros sont justes, mais
  rien ne dit lequel est lequel. Le lecteur croit à une contradiction.
- vectorz n'a aucune version en préparation : toutes ses versions sont étiquetées, jusqu'à
  `v0.23.0`. Le bouton et la carte tombent donc sur « – ». Le lecteur croit que la version manque.
- La pastille porte une infobulle « Dernière version étiquetée du projet ». Le bouton et la carte
  n'ont aucune légende.

Pointeurs :

- `products/cop1/packages/web/src/board/Board.tsx` — `currentVer` (bouton), classe `pv` (carte),
  classe `bv` (pastille).
- `products/cop1/packages/web/src/board/Chrome.tsx` — `latestTaggedVersion`.
- `products/cop1/packages/app/src/features/board/ezkPlanTranslator.ts` — `current` vient de
  `versions.courante`.

**Faire le point (demande du PO).** Avant de coder, vérifier sur les trois projets que chaque
numéro affiché est juste par rapport à `ezk backlog version` et `git tag`. Si un numéro est faux,
et pas seulement mal légendé, le noter dans cette fiche avant le passage à « prête ».

## Proposition

- Le bouton et la carte du sélecteur montrent **les deux** numéros, chacun avec son libellé court.
  Exemple : `samplerz · livrée v0.9.5 · prépare v1.0.0`.
- Sans version en préparation, le libellé le dit en mots (« rien en préparation »), jamais par un
  « – » seul.
- La pastille d'à côté disparaît si elle répète le bouton. Sinon, elle garde un libellé visible,
  pas seulement une infobulle.
- La forme exacte se cale sur la maquette (`docs/maquettes/board-ezk-dashboard.html`). Si la
  maquette ne montre qu'un numéro, le PO tranche lequel garder.

## Critères d'acceptation

- [ ] Le bouton du projet, la carte du sélecteur et la pastille montrent, pour un même projet, des
      numéros qui ne se contredisent pas, chacun accompagné d'un libellé visible.
- [ ] Un projet sans version en préparation n'affiche jamais « – » seul : un texte dit pourquoi.
- [ ] Sur les trois projets du poste (vectorz, samplerz, muti), chaque numéro affiché correspond à
      `ezk backlog version` et à `git tag` du projet.
- [ ] Un test de `Board.test.tsx` couvre les deux cas : un projet avec une version en préparation,
      un projet sans.

## Comment vérifier

```bash
pnpm --dir products/cop1/packages/web test -- Board
```

Puis, en vrai : `pnpm cop1:dev`, ouvrir mission control, et pour chaque projet comparer le bouton,
la carte du sélecteur et la pastille à :

```bash
ezk --root <projet> backlog version
git -C <projet> tag --sort=-v:refname | head -3
```

Preuve avant / après : capture du bouton et de la fenêtre « Choisir un projet », pour vectorz et
samplerz.

## Données affichées et leur source

| donnée affichée | commande et champ publiés | statut |
|---|---|---|
| version en préparation | `ezk board show --json` → `versions.courante`, puis `versions.lots[]` | publié |
| dernière version étiquetée | `ezk board show --json` → page Versions, `prochaineCoupe.derniereEtiquette` | publié |

## Notes

- Captures du PO jointes au message du 2026-12-13 (pas versionnées dans le dépôt).
- Fiches voisines déjà livrées, sans doublon : la page Versions
  ([20261124111115783](done/20261124111115783_page-versions-et-page-d-une-version.md)) et les
  versions publiées comme coupes
  ([20261114131612759](done/20261114131612759_versions-publiees-comme-coupes.md)).
