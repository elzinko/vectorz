---
schema: method-review@0.2
fiche: "20261212140709207"
branch: "feat/20261212140709207-promesse-de-retro-et-verdict"
product: "mega-city"
method:
  name: "ezk-sprint"
  version: "0.1.0"
status: changes-requested
verdict: NO-GO
relecteur: "ezk-reviewer"
date: "2026-12-12"
criteres:
  - n: 1
    prouve: true
    preuve: "retro-captures --check EXIT=0 ; 2 promesses en --json ; refus testés retro-capture.test.ts ; decide intact a l octet"
  - n: 2
    prouve: false
    preuve: "fenetre bornee au jour entier : un symptome du jour de livraison, avant elle, est compte ; verdict.test.ts:119 fige n+1 jours"
  - n: 3
    prouve: true
    preuve: "ordre et report couverts verdict.test.ts et mesure-releve.test.ts ; fragile tant que le P0 tient"
  - n: 4
    prouve: true
    preuve: "check --write ecrit un releve, code 1 si deja la, code 2 sans valeur, rien sans --write"
  - n: 5
    prouve: true
    preuve: "show sans releve : releve null, listes vides ; releve corrompu EXIT=1 ; board:contract a jour ; manifeste"
  - n: 6
    prouve: true
    preuve: "2 promesses pas-commencee, 7 a outiller sur vectorz"
created: "2026-12-12"
---

# Review — 20261212140709207

## Résumé

NO-GO : P0 fenetre au jour entier (verdict.ts) ; 5 P2 : erreur d ecriture non rattrapee, catch muet sur compte rendu illisible, export mort jourLocal, message livraison vide, double compte de deux releves le meme jour.

## Rendus

N.A.

## Matrice de validation

tests cibles 363 verts ; gate non jouee par le relecteur

## À tester

symptome le jour de la livraison avant elle ; symptome apres c(n+1) le meme jour

## Qualité

N.A.

## Provisioning / preview

aucun

## Trouvailles

N.A.
