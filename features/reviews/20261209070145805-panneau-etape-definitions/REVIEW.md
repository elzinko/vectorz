---
schema: method-review@0.2
fiche: "20261209070145805"
branch: "feat/20261209070145805-panneau-etape-definitions"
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
    preuve: "ProcessMap.test : onOpenObjet appelé avec agent ezk-reviewer ; ObjetPages.board.test : le clic ouvre la page de l agent"
  - n: 2
    prouve: true
    preuve: "ProcessMap.test : onOpenObjet appelé avec la règle adversarial-review-before-merge, titre clair"
  - n: 3
    prouve: true
    preuve: "ObjetPages.board.test : retour par le fil → Process › Le sprint › Revue adverse ; ProcessMap.test initialFocus/onFocusChange"
  - n: 4
    prouve: true
    preuve: "ProcessMap.test : règle hors catalogue, PO humain, agent inconnu et loi non lue → texte, aucun bouton"
  - n: 5
    prouve: true
    preuve: "typecheck 0 ; vitest web 1176/1176 ; lint racine vert"
created: "2026-12-09"
---

# Review — 20261209070145805

## Résumé

Le panneau d'une étape du schéma Process rend ses agents et ses règles cliquables quand la loi publiée les connaît ; texte sinon. Le retour par le fil d'Ariane rouvre le schéma au même zoom ; le menu rouvre la vue d'ensemble.

## Rendus

N.A.

## Matrice de validation

typecheck web ✅ · tests web 1176/1176 ✅ · lint racine ✅ · captures avant/après ✅

## À tester

Process › Le sprint › Revue adverse : cliquer ezk-reviewer puis revenir par le fil d'Ariane ; cliquer une règle ; vérifier qu'une règle hors catalogue reste du texte

## Qualité

N.A.

## Provisioning / preview

aucun : app web cop1, lancer pnpm cop1:dev

## Trouvailles

N.A.
