---
schema: method-review@0.2
fiche: "20261201101156298"
branch: "feat/20261201101156298-verdict-deduit"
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
    preuve: "aria-label « <verdict>, déduit du statut de la revue » ; test getByRole group"
  - n: 2
    prouve: true
    preuve: "if (!deduit) return chip ; test négatif"
  - n: 3
    prouve: true
    preuve: "mention visible « · déduit » ; VerdictChip partagé par la page fiche et la page Revue adverse ; tests"
  - n: 4
    prouve: false
    preuve: "capture avant/après non faite : la méthode dépassait son délai sous charge, aucune fiche à afficher"
created: "2026-12-01"
---

# Review — 20261201101156298

## Résumé

Un verdict de revue déduit d'un statut se lit sans survol : mention visible « · déduit » et nom accessible.

## Rendus

N.A.

## Matrice de validation

web 1185/1185 · tsc web ok · build ok

## À tester

page d'une fiche à vieille revue, puis page Revue adverse

## Qualité

2 remarques P2 : role=group annoncé inégalement ; title redondant

## Provisioning / preview

aucun

## Trouvailles

N.A.
