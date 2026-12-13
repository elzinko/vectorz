---
id: "20261213181623703"
title: "Mission control : le sélecteur de projet montre la dernière version étiquetée, et elle seule"
type: bug
priority: P1
product: cop1
milestone: board
version:
labels: [theme:mission-control, versions]
status: shipped
pr: "local (de85d1b6)"
evidence: before-after
created: 2026-12-13
---

# 20261213181623703 — Mission control : le sélecteur de projet montre la dernière version étiquetée, et elle seule

**En clair.** En haut de mission control, deux numéros de version s'affichent côte à côte et se
contredisent : samplerz montre `v1.0.0` dans le bouton et `v0.9.5` juste à côté ; vectorz montre
« – ». Le bouton annonce une version future, que la méthode ne fixe plus d'avance. On n'affiche
plus qu'un numéro : la dernière version étiquetée du projet, partout.

**Si tu arrives frais.** Mission control est l'écran web de la méthode (`products/cop1`). Le
**sélecteur de projet** est le bouton en haut à gauche ; il ouvre la fenêtre « Choisir un projet ».
Une **étiquette** est le tag git `vX.Y.Z` posé quand on coupe une version.

## Contexte / Problème

Constaté par le PO le 2026-12-13, captures à l'appui :

1. **vectorz** : bouton `vectorz –`, pastille `v0.23.0` à côté.
2. **Fenêtre « Choisir un projet »** : la carte vectorz affiche `–` ; samplerz affiche `v1.0.0` ;
   muti affiche `v1.8.0`.
3. **samplerz** : bouton `samplerz v1.0.0`, pastille `v0.9.5` à côté.

**Cause, lue dans le code.** Deux sources différentes, sans légende :

```
bouton du projet      ─┐
carte du sélecteur    ─┴─> versions.courante       = le lot de fiches marqué d'une version future
pastille à côté       ───> derniereEtiquette       = la dernière version étiquetée
```

**Pourquoi le bouton a tort.** Depuis l'ADR-0083, amendé par l'ADR-0088, on prépare le travail
par objectif (milestone). Le numéro de version se pose à la coupe, après test, quand on veut. On ne
connaît donc pas la version suivante d'avance. `versions.courante` ne vit plus que par d'anciens
champs `version:` restés sur des fiches de samplerz et de muti. L'afficher fait croire à un plan de
versions qui n'existe plus.

**Le point, fait le 2026-12-13.** Aucun numéro n'est faux. Chacun recopie fidèlement ce que la
méthode publie. Le défaut est dans la présentation.

| projet | bouton et carte (`versions.courante`) | pastille (`derniereEtiquette`) | étiquettes git |
|---|---|---|---|
| vectorz | aucune → « – » | `v0.23.0` | `v0.23.0` en dernier |
| samplerz | `v1.0.0`, état « en cours » | `v0.9.5` | `v0.9.5` en dernier |
| muti | `v1.8.0`, état « à clore » | `v1.7.0` | `v1.7.0`, puis des `-rc` |

Trois constats en sortent :

1. **Le « – » de vectorz veut dire « tout est étiqueté ».** C'est un bon état, mais l'écran le
   montre comme un manque.
2. **Le bouton ne dit pas l'état du lot.** samplerz `v1.0.0` est en travail. muti `v1.8.0` est
   entièrement livrée et attend seulement sa coupe. L'écran affiche les deux de la même façon.
3. **La pastille a changé de sens depuis la maquette.** Dans
   `docs/maquettes/board-ezk-dashboard.html`, la pastille `bv` est collée au nom de l'outil
   (« board v0.11.0 »). Elle donne la version de la méthode, la même quel que soit le projet
   choisi. Le code l'a déplacée à côté du bouton du projet, avec un autre sens : la dernière
   étiquette du projet choisi. Changement fait lors de la reprise de l'habillage de la maquette, le
   2026-11-26 (commit `3a29f901`).

La maquette affiche elle aussi « — » quand aucune version n'est en préparation : elle n'avait pas
prévu le cas d'un projet entièrement étiqueté.

## Valeur

Le sélecteur est le premier endroit que le PO lit en ouvrant mission control. Un numéro faux ou
ambigu à cet endroit fait douter de tout le reste de l'écran. Il pousse aussi à vérifier à la main
dans git, ce que mission control doit justement éviter.

## Proposition

- Le **bouton du projet** et la **carte du sélecteur** affichent la dernière version étiquetée du
  projet : la même donnée que la pastille aujourd'hui.
- La **pastille** à côté du bouton disparaît : elle ferait doublon.
- Un projet qui n'a encore **aucune étiquette** l'écrit en mots (« pas encore de version »), jamais
  par un « – » seul.
- L'écran n'affiche plus `versions.courante` nulle part dans le sélecteur.
- **Hors de cette fiche** : la page Versions et le reste de mission control. Le nettoyage des
  anciens champs `version:` dans samplerz et muti se décide à part.

Écart assumé avec la maquette : elle montrait la version du lot dans le bouton. Le modèle a changé
depuis (ADR-0088), et le PO a tranché le 2026-12-13 : « on ne doit afficher que la dernière
version ».

## Critères d'acceptation

- [x] Le bouton du projet et sa carte dans « Choisir un projet » affichent le même numéro : la
      dernière version étiquetée publiée par la méthode.
- [x] Aucune pastille de version ne reste à côté du bouton.
- [x] Un projet sans aucune étiquette affiche « pas encore de version », jamais « – » seul.
- [x] `Board.test.tsx` couvre deux cas : un projet avec une étiquette et un lot `courante` d'une
      autre version (seule l'étiquette s'affiche), et un projet sans étiquette.

## Comment vérifier

```bash
pnpm --dir products/cop1/packages/web test -- Board
```

Puis, en vrai : `pnpm cop1:dev`, ouvrir mission control. Pour chaque projet, comparer le bouton et
sa carte à la dernière étiquette :

```bash
ezk --root <projet> board show --json   # champ versions.prochaineCoupe.derniereEtiquette
git -C <projet> tag -l 'v*' --sort=-v:refname
```

Attendu le 2026-12-13 : vectorz `v0.23.0`, samplerz `v0.9.5`, muti `v1.7.0`.

Preuve avant / après : capture du bouton et de la fenêtre « Choisir un projet », pour vectorz et
samplerz.

**Avant / après** (règle `development/pr-before-after-media`), pris le 2026-12-13 sur une instance de la
branche (ports 5383 et 4453) :

| Vue | Avant | Après |
|---|---|---|
| vectorz | ![vectorz avant : bouton « vectorz – », pastille v0.23.0 à côté](../../docs/pr-evidence/20261213181623703/vectorz-before.png) | ![vectorz après : bouton « vectorz v0.23.0 », plus de pastille](../../docs/pr-evidence/20261213181623703/vectorz-after.png) |
| Choisir un projet | ![avant : vectorz « – », samplerz v1.0.0](../../docs/pr-evidence/20261213181623703/selecteur-before.png) | ![après : vectorz v0.23.0, samplerz v0.9.5, muti v1.7.0](../../docs/pr-evidence/20261213181623703/selecteur-after.png) |
| samplerz | ![samplerz avant : bouton v1.0.0, pastille v0.9.5](../../docs/pr-evidence/20261213181623703/samplerz-before.png) | ![samplerz après : bouton v0.9.5 seul](../../docs/pr-evidence/20261213181623703/samplerz-after.png) |

## Données affichées et leur source

| donnée affichée | commande et champ publiés | statut |
|---|---|---|
| dernière version étiquetée | `ezk board show --json` → `versions.prochaineCoupe.derniereEtiquette` | publié |
| version du lot en préparation | `ezk board show --json` → `versions.courante` | retiré du sélecteur |

## Notes

- Captures du PO jointes au message du 2026-12-13 (pas versionnées dans le dépôt).
- Fiches voisines déjà livrées, sans doublon : la page Versions
  ([20261124111115783](20261124111115783_page-versions-et-page-d-une-version.md)) et les
  versions publiées comme coupes
  ([20261114131612759](20261114131612759_versions-publiees-comme-coupes.md)).
- Le modèle : [ADR-0083](../../products/mega-city/docs/adr/0083-version-etiquette-milestone-unite-de-preparation.md),
  amendé par [ADR-0088](../../products/mega-city/docs/adr/0088-deux-plans-milestone-unite-du-lancement-version-coupe.md).
- Pour muti, `git tag --sort=-v:refname` classe `v1.7.0-rc.6` avant `v1.7.0`. La méthode publie
  bien `v1.7.0` : c'est la bonne valeur.

- Effet assumé hors du sélecteur : le libellé d'un projet sans étiquette passe de « aucune version »
  à « pas encore de version » partout où `latestTaggedVersion` sert, donc aussi dans la puce de
  version de la carte projet (vue d'ensemble, page Projets). Même donnée, même mot partout. Relevé par
  la revue adverse du 2026-12-13.
- Retour du PO après test sur main, le 2026-12-13, relayé par le pilote : « ok ca me va, mais je
  prefererais positionner la version en dehors de la liste qui contient le nom du projet , à droite
  comme avant ». Correctif : la version sort du bouton déroulant et revient à droite de lui, à la
  place de l'ancienne pastille, avec la nouvelle donnée (dernière version étiquetée, ou « pas encore
  de version »). La carte de « Choisir un projet » ne change pas. Le critère « aucune pastille à côté
  du bouton » visait le doublon : il n'y a toujours qu'un seul numéro en haut de l'écran. Capture sur samplerz (le plan de vectorz dépassait le délai sous la charge de la machine) :
  [après correctif](../../docs/pr-evidence/20261213181623703/version-a-droite-after.png).
- Passée « prête » le 2026-12-13, sur la réponse du PO relayée par le pilote : « Oui, prête ».
