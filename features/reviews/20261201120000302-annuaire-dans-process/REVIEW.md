---
schema: method-review@0.2
fiche: "20261201120000302"
branch: "feat/20261201120000302-annuaire-dans-process"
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
    preuve: "Board.tsx GLOBAL_NAV=[fleet], test Board « Global ne garde que Projets »"
  - n: 2
    prouve: true
    preuve: "ProcessTabs.test « déroulé ouvert par défaut »"
  - n: 3
    prouve: true
    preuve: "ProcessTabs.test « six onglets » avec données"
  - n: 4
    prouve: true
    preuve: "ObjetPages.board.test, Board.test (Carte, Catalogue), ProcessTabs.test (catégorie Règles)"
  - n: 5
    prouve: true
    preuve: "build ok, racine 1149/1149, web 1182/1182, typecheck web ok"
created: "2026-12-01"
---

# Review — 20261201120000302

## Résumé

L'Annuaire de la méthode devient l'onglet « L'annuaire » de la page Process ; le menu Global ne garde que Projets.

## Rendus

N.A.

## Matrice de validation

build ok · tests racine 1149/1149 · web 1182/1182 · typecheck web ok · captures avant/après

## À tester

Process › L'annuaire ; page Loi › Annuaire de la méthode → ; retour depuis un objet

## Qualité

3 remarques P2 non bloquantes : a11y clavier des onglets (convention existante), remontage de l'Annuaire à chaque bascule, double titre

## Provisioning / preview

aucun

## Trouvailles

N.A.
