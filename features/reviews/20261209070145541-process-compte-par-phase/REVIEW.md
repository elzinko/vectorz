---
schema: method-review@0.2
fiche: "20261209070145541"
branch: "feat/20261209070145541-process-compte-par-phase"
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
    preuve: "ProcessMap.tsx réutilise buildRows+applyCriteria+HIDE_PARKED_AT_OPEN comme FichesView ; test backlog 3, sprint 1"
  - n: 2
    prouve: true
    preuve: "rétro sans bucket → « N étapes » seul ; partie archive sortie de la fiche vers 20261209202801520"
  - n: 3
    prouve: true
    preuve: "gardes level > 0 sur cases et SVG interne ; test vue d’ensemble puis zoom"
  - n: 4
    prouve: true
    preuve: "ProcessView.test it.each sur les 5 blocs ; AnnuaireView inchangé, ProcessTabs.test vert"
  - n: 5
    prouve: true
    preuve: "rows null → libellé sans « · fiches » ; test fiches non lues"
  - n: 6
    prouve: true
    preuve: "typecheck 0, vitest web 1165/1165, lint vert"
created: "2026-12-09"
---

# Review — 20261209070145541

## Résumé

Le déroulé de Process ne garde que En clair et le schéma ; chaque phase porte « N étapes · M fiches », les cases et boucles internes viennent au zoom. Deux remarques P2 traitées : comptage rattaché par id de skill, critère 2 scindé (archive → fiche sœur).

## Rendus

N.A.

## Matrice de validation

typecheck web ✅ · tests web 1165/1165 ✅ · lint racine ✅ · captures avant/après ✅

## À tester

Process › Le déroulé : comparer le compte du backlog à la page Fiches filtrée idée + prête ; zoomer sur Le sprint

## Qualité

N.A.

## Provisioning / preview

aucun : app web cop1, lancer pnpm cop1:dev

## Trouvailles

N.A.
