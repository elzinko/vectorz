---
schema: method-review@0.2
fiche: "20261129191420785"
branch: "feat/20261129191420785-board-show-titre"
product: "mega-city"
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
    preuve: "202 fiches livrées réelles : 165 références séparées, 0 anomalie ; test 19/19"
  - n: 2
    prouve: true
    preuve: "37 sans référence → integration vide, sans erreur ; test"
  - n: 3
    prouve: true
    preuve: "104 comptes rendus réels relus, title inchangé, aucune écriture"
  - n: 4
    prouve: true
    preuve: "board:contract --check vert ; build ok ; vitest cop1 app 729/729"
created: "2026-12-01"
---

# Review — 20261129191420785

## Résumé

ezk board show --json publie le titre d'une fiche livrée sans sa référence (titre) et la référence à part (integration) ; title inchangé.

## Rendus

N.A.

## Matrice de validation

test ciblé 19/19 · contrat à jour · cop1 app 729/729 · gate mega-city 2841/2846 : 5 délais dépassés reproduits à l'identique sur main (environnement chargé)

## À tester

ezk board show --json : sprints[].livrees[] porte titre et integration

## Qualité

P2 : branche (PR …) morte dans TRAILING_REFERENCE, cleanTitle l'efface avant ; P2 : gate rouge sur délais préexistants

## Provisioning / preview

aucun

## Trouvailles

N.A.
