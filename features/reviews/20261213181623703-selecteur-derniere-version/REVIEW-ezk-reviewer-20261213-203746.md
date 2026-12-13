---
schema: method-review@0.2
fiche: "20261213181623703"
branch: "feat/20261213181623703-selecteur-derniere-version"
product: "cop1"
method:
  name: "ezk-sprint"
  version: "0.0.0"
status: approved
verdict: GO
relecteur: "ezk-reviewer"
date: "2026-12-13"
criteres:
  - n: 1
    prouve: true
    preuve: "Board.tsx:506 (bouton) et :712 (carte) appellent latestTaggedVersion ; test vert ; mutation versions.current fait tomber 3 et 2 tests ; captures après vectorz v0.23.0, samplerz v0.9.5, muti v1.7.0"
  - n: 2
    prouve: true
    preuve: ".bv retirée de Board.tsx et board.css ; test : .bv absente et v0.23.0 une seule fois en haut ; mutation fait tomber 1 test"
  - n: 3
    prouve: true
    preuve: "Chrome.tsx:9 « pas encore de version » ; test sans étiquette vérifie bouton et carte et refuse – et —"
  - n: 4
    prouve: true
    preuve: "Board.test.tsx:331-384, deux cas (étiquette v0.23.0 vs lot v9.9.9 ; sans étiquette) ; web 1193 tests verts, typecheck 0"
created: "2026-12-13"
---

# Review — 20261213181623703

## Résumé

Le sélecteur de projet n'affiche plus que la dernière version étiquetée ; pastille en doublon supprimée ; « pas encore de version » sans étiquette.

## Rendus

N.A.

## Matrice de validation

web vitest 1193 ✅ · cop1 racine 1204 ✅ · mega-city typecheck+vitest 3109+test:scripts 52 suites ✅ · lint racine ❌ préexistant sur main (docs/mesures JSON du sprint 116, hors story ; web exclu du lint)

## À tester

pnpm cop1:dev, ouvrir le sélecteur : vectorz v0.23.0, samplerz v0.9.5, muti v1.7.0

## Qualité

Constats P2 non bloquants : libellé partagé avec ProjectCard (assumé dans la fiche) ; repli versions.past de latestTaggedVersion quand versionsPage manque (préexistant) ; « non publié » pendant le chargement (préexistant, testé) ; commande « Comment vérifier » ne filtre pas.

## Provisioning / preview

aucun

## Trouvailles

N.A.
