---
schema: method-review@0.2
fiche: "20261128120000201"
branch: "feat/20261128120000201-check-criteres"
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
    preuve: "vraie fiche sabotée : check --strict exit 1 et fichier nommé ; cas 2a du script"
  - n: 2
    prouve: true
    preuve: "check --strict sur le dépôt exit 0, 732 fiches"
  - n: 3
    prouve: true
    preuve: "seules les shipped et pr-local visées ; tests idea, superseded, merged, split, ready, parked"
  - n: 4
    prouve: true
    preuve: "4 fiches fautives traitées ; scan indépendant 496 shipped + 209 pr-local sans manque"
created: "2026-12-01"
---

# Review — 20261128120000201

## Résumé

ezk backlog check refuse une fiche livrée sans sa section Critères d'acceptation et nomme le fichier.

## Rendus

N.A.

## Matrice de validation

src/backlog 307/307 · aggregate-apply-bin 15/15 · test-check-fiches.sh vert · check --strict exit 0

## À tester

retirer le titre d'une fiche livrée dans une copie : check --strict sort 1 et nomme le fichier

## Qualité

P1 : 3 fiches historiques cochées sans note de provenance (cases vérifiées exactes) ; P2 : titre ### non reconnu ; P2 : seul --strict échoue

## Provisioning / preview

aucun

## Trouvailles

N.A.
