---
schema: method-review@0.2
fiche: "20261209202801520"
branch: "feat/20261209202801520-archive-hors-du-schema"
product: "cop1"
method:
  name: "ezk-sprint"
  version: "0.1.0"
status: approved
verdict: GO
relecteur: "ezk-reviewer"
date: "2026-12-09"
criteres:
  - n: 1
    prouve: true
    preuve: "test de tête retourné ; ancienne et nouvelle mise en page identiques sur le flux (phases, étapes, 7 arcs)"
  - n: 2
    prouve: true
    preuve: "ProcessMap.test.tsx vérifie l absence de L archive, du bouton de zoom et de hors du flux ; 25 tests verts"
  - n: 3
    prouve: true
    preuve: "grep toolsLabel|Boîte à outils|pr-p-tag vide ; hue-tool, pr-tools-label, TOOL_HEAD/FOOT retirés"
  - n: 4
    prouve: true
    preuve: "process show --json : ezk-archive outil=true ; aucun fichier de mega-city touché"
  - n: 5
    prouve: true
    preuve: "help --json liste ezk-archive"
  - n: 6
    prouve: true
    preuve: "deroule-before.png (4 boîtes) et deroule-after.png (3 phases) liées dans la fiche"
created: "2026-12-09"
---

# Review — 20261209202801520

## Résumé

Le schéma Process ne dessine plus l'archive (skill outil). Le flux backlog, sprint, rétro est identique, prouvé par comparaison de l'ancienne et de la nouvelle mise en page sur le vrai contrat. Code de la boîte à outils retiré.

## Rendus

N.A.

## Matrice de validation

gate pnpm gate verte (2894 tests, 52 suites bash) ; tests web 1176 verts ; tsc web vert

## À tester

pnpm cop1:dev puis Process › Le déroulé : trois boîtes, aucune archive ; L'annuaire liste toujours ezk-archive

## Qualité

P1 non bloquant : la page de l'archive dans l'Annuaire (ObjetView) affiche encore « Sa rangée du process » avec « Voir le process → ». P2 corrigés : commentaire processShow.ts, firstStep restreint au flux, critère 1 de la fiche amendé.

## Provisioning / preview

aucun

## Trouvailles

N.A.
