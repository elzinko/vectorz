---
id: "20261104204526516"
title: Une commande vérifie que le serveur de mission control sert ce que la méthode publie, projet par projet
type: feature
priority: P1
product: cop1
milestone: donnees-justes
version:
labels: [theme:mission-control, theme:qualite]
status: shipped
pr: "local (f502bca0)"
evidence: none # une commande de contrôle de plus, aucun écran modifié
created: 2026-11-04
---

# 20261104204526516 — Une commande vérifie que mission control sert ce que la méthode publie

**En clair.** Le 2026-11-04, la vue Recettes de vectorz montrait 2 recettes au lieu de 3. Le serveur
de mission control lisait un autre dossier que celui du projet. Personne ne l'a vu, sauf par une
relecture de captures. Une commande compare maintenant, projet par projet, ce que le serveur sert à ce
que la méthode publie. Elle affiche aussi le dossier lu. « Mission control affiche les bonnes données »
devient un contrôle qu'on rejoue en une commande.

**Si tu arrives frais.** Mission control est l'app web de cop1 (`products/cop1/packages/web`). Un
serveur local, le démon (`products/cop1/packages/app`), la sert. Le démon ne calcule rien : il relaie
ce que la méthode publie par `ezk … --json` (ADR-086), sous des routes comme `/api/recipes/<projet>`,
`/api/process/<projet>`, `/api/board`.

## Contexte / Problème

- cop1 n'a aucun test qui confronte le démon qui tourne à la méthode. Ses tests rendent un composant
  seul, avec des données écrites à la main (constaté le 2026-11-04, toujours vrai le 2026-12-01 : ni
  configuration Playwright, ni spec dans `products/cop1`).
- Le 2026-11-04, la vue Recettes de vectorz montrait 2 recettes sur une instance lancée depuis un
  worktree, et 3 sur l'instance du dossier principal. L'écart venait du dossier lu par le démon, pas
  de l'écran. Trois fiches livrées depuis citent encore ce piège.
- Le PO a redemandé le 2026-12-01 que « la méthode affiche des données correctes sur mission
  control ». Aujourd'hui, seule une relecture humaine le garantit.

## Valeur

Sans ce contrôle, chaque écart entre le démon et la méthode se découvre à l'œil, après coup, souvent
par le PO. Le run du 28 novembre au 1er décembre a touché 29 pages : chacune peut lire le mauvais
dossier ou un relais périmé sans que rien ne casse. Avec la commande, un écart casse en une ligne qui
nomme la route, le projet et les deux valeurs. C'est le socle de l'objectif « Mission control dit
vrai » : les autres fiches de l'objectif ajoutent des routes à cette même commande.

## Proposition

- Une commande locale de cop1, `pnpm cop1:verifier`, lancée contre un démon qui tourne (son adresse
  en option, celle de `cop1:dev` par défaut).
- Pour chaque projet que le démon connaît, elle interroge quatre routes du démon : le tableau
  (`/api/board`), les recettes, le process et la cloche (`/api/now`). Elle lance la commande `ezk`
  correspondante sur le dossier du projet, puis compare un compteur de chaque réponse : nombre de
  fiches, de recettes, d'étapes, d'alertes.
- Un écart la fait sortir en code 1, en nommant la route, le projet, la valeur servie et la valeur
  attendue.
- Elle affiche le dossier lu pour chaque projet. Un dossier sous `.claude/worktrees/` est signalé.
- Un projet témoin, dans les fixtures de test, permet de la jouer dans la gate de cop1 sans les vrais
  projets.

Hors de cette fiche : ouvrir les écrans dans un navigateur et relire ce qu'ils affichent. C'est la
fiche suivante [Un test de navigateur relit les écrans de mission control](../20261201120000301_test-navigateur-relit-les-ecrans.md) :
elle ajoute Playwright, une dépendance que cop1 n'a pas encore.

## Critères d'acceptation

- [x] La commande couvre les quatre routes citées pour chaque projet connu du démon, et liste ce
  qu'elle a couvert.
- [x] Un écart entre la route et `ezk --json` la fait sortir en code 1, avec la route, le projet, la
  valeur servie et la valeur attendue.
- [x] Le dossier lu s'affiche pour chaque projet ; un dossier de worktree est signalé.
- [x] Sur le projet témoin, un test de la gate de cop1 la joue et la voit passer.
- [x] Un écart provoqué sur le projet témoin (une recette ajoutée côté méthode seulement) la fait
  échouer, dans un test de la gate.

## Comment vérifier

- `pnpm cop1:dev`, puis `pnpm cop1:verifier` : la commande passe et liste routes et projets couverts.
- `pnpm test -- verifier` : les deux tests du projet témoin (passe, puis échec provoqué) sont verts.

## Dépendances

- Aucune dépendance externe nouvelle : la commande appelle le démon en HTTP et `ezk` en sous-processus,
  deux choses que cop1 fait déjà (accès constaté le 2026-12-01).

## Notes

- Origine : bilan du run du 2026-11-04, demandé par le PO après l'arrêt.
- Grooming du 2026-12-01, en autonomie (run /goal du PO) : quatre techniques jouées. « Couper au plus
  petit morceau utile » : le navigateur part dans une fiche suivante, le contrôle porte sur le démon,
  là où l'écart 2 contre 3 est né. « Mesurer le coût de ne rien faire » : section Valeur. « Constater
  les dépendances » : aucune nouvelle. « Avis d'architecte », porté par le pilote : la commande vit
  dans cop1, à côté du démon, pas dans la méthode, car elle teste le relais de cop1. Nom choisi :
  `cop1:verifier`.
- Lien utile : [la vue Recettes](20261104090518109_mission-control-montre-les-recettes.md), où
  l'écart 2 contre 3 a été vu.
