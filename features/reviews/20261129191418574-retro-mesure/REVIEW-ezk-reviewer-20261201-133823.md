---
schema: method-review@0.2
fiche: "20261129191418574"
branch: "feat/20261129191418574-retro-mesure"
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
    preuve: "capture avec mesure publiée ; 66 captures anciennes publient une mesure vide sans erreur"
  - n: 2
    prouve: true
    preuve: "gabarit porte la ligne mesure ; --check accepte une capture valide et refuse une mesure non texte"
  - n: 3
    prouve: true
    preuve: "aucun contrat versionné pour retro captures : sans objet ; board:contract vert"
  - n: 4
    prouve: true
    preuve: "66 captures passent, aucune éditée"
created: "2026-12-01"
---

# Review — 20261129191418574

## Résumé

ezk retro captures --json publie la mesure de chaque proposition de rétro.

## Rendus

N.A.

## Matrice de validation

vitest ciblé 113/113 · tsc ok · board:contract ok · lecteur cop1 9/9

## À tester

ezk retro captures --json : chaque action porte mesure

## Qualité

P2 : mesure: vide (null YAML) refusé ; le lecteur de mission control ne lit pas encore mesure

## Provisioning / preview

aucun

## Trouvailles

N.A.
