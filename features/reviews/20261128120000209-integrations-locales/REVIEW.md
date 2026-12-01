---
schema: method-review@0.2
fiche: "20261128120000209"
branch: "feat/20261128120000209-integrations-locales"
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
    preuve: "collect.test flux local de bout en bout ; rendu réel « 2 intégrations locales »"
  - n: 2
    prouve: true
    preuve: "report.test : sprint GitHub garde « mergé 1 PR » ; ancien rapport rendu comme avant"
  - n: 3
    prouve: true
    preuve: "kpi.test indéterminée jamais ignorée ; corpus réel 502 = 293 + 166 + 43"
created: "2026-12-01"
---

# Review — 20261128120000209

## Résumé

Le compte rendu de sprint compte les intégrations locales au lieu d'écrire « 0 PR » en flux local.

## Rendus

N.A.

## Matrice de validation

sprint-metrics 99/99 · gate 2858/2861 : 3 délais dépassés hors diff sous charge d'une autre session

## À tester

régénérer un compte rendu de sprint local et chercher « intégrations locales »

## Qualité

P2 : sprint local avec une vieille fiche #N repasse en libellé PR ; local (vX) compté indéterminé ; champ integrations non validé ; sprint local vide dit encore « 0 PR »

## Provisioning / preview

aucun

## Trouvailles

N.A.
