---
schema: method-review@0.2
fiche: "20261201120000304"
branch: "feat/20261201120000304-fiches-sous-charge"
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
    preuve: "ezkSource garde la lecture ok avec staleReason ; tests démon tombent sous retrait du correctif"
  - n: 2
    prouve: true
    preuve: "sans lecture réussie : unavailable et raison ; test"
  - n: 3
    prouve: true
    preuve: "FichesPlanMissing ; 2 tests web tombent sous retrait"
  - n: 4
    prouve: true
    preuve: "tests : « affichées sur » et « aucune fiche » absents si plan non ok"
  - n: 5
    prouve: true
    preuve: "build 0 ; racine 1152 ; web 1186 ; tsc web 0"
created: "2026-12-01"
---

# Review — 20261201120000304

## Résumé

Quand la méthode tarde, mission control garde la dernière lecture réussie et la page Fiches dit indisponible au lieu de 0.

## Rendus

N.A.

## Matrice de validation

build 0 · racine 1152/1152 · web 1186/1186 · tsc web 0 · mutation : tests rouges sans le correctif

## À tester

page Fiches sur une instance chargée

## Qualité

P2 : refreshing reste vrai entre deux relectures après un échec (poll à vide, sans danger)

## Provisioning / preview

aucun

## Trouvailles

N.A.
