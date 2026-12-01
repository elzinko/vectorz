---
schema: method-review@0.2
fiche: "20261104204526516"
branch: "feat/20261104204526516-cop1-verifier"
product: "cop1"
method:
  name: "ezk-sprint"
  version: "0.1.0"
status: approved
verdict: GO
relecteur: "ezk-reviewer"
date: "2026-12-01"
criteres:
  - n: 1
    prouve: true
    preuve: "run réel : 3 projets × 4 routes listées ; ROUTES = board/recipes/process/now"
  - n: 2
    prouve: true
    preuve: "run réel exit 1 ; message « servi X, attendu Y » ; test #2"
  - n: 3
    prouve: true
    preuve: "run réel : dossier lu par projet, worktree signalé"
  - n: 4
    prouve: true
    preuve: "test témoin #1 vert dans pnpm test (1156/1156)"
  - n: 5
    prouve: true
    preuve: "test #2 vert ; mutation d un compteur fait échouer le test #1"
created: "2026-12-01"
---

# Review — 20261104204526516

## Résumé

pnpm cop1:verifier compare, projet par projet, quatre routes du serveur de mission control aux sorties ezk --json, et affiche le dossier lu.

## Rendus

N.A.

## Matrice de validation

tests racine 1156/1156 · run réel 12 contrôles, écarts = délais du démon sous charge, signalés en code 1

## À tester

pnpm cop1:dev puis pnpm cop1:verifier

## Qualité

2 remarques P2 : pas de relecture si un projet manque de /api/board ; le contrôle double la charge de ezk

## Provisioning / preview

aucun

## Trouvailles

N.A.
