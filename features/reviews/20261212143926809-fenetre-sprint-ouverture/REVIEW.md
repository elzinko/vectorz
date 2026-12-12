---
schema: method-review@0.2
fiche: "20261212143926809"
branch: "feat/20261212143926809-fenetre-sprint-ouverture"
product: "mega-city"
method:
  name: "ezk-sprint"
  version: "0.1.0"
status: approved
verdict: GO
relecteur: "ezk-reviewer"
date: "2026-12-12"
criteres:
  - n: 1
    prouve: true
    preuve: "duration.test.ts : checkpoint sans slug antérieur à l ouverture → null ; collect-opened-at.test.ts : fenêtre 10:00 → 12:30"
  - n: 2
    prouve: true
    preuve: "collect-opened-at.test.ts : test de priorité inchangé et vert ; nouveau test au slug antérieur"
  - n: 3
    prouve: true
    preuve: "collect-opened-at.test.ts : grain sprint, 120 jetons, mention mesurée, « 120 tokens » en clair"
  - n: 4
    prouve: true
    preuve: "collect-opened-at.test.ts : aucun relevé → non mesurés, pas de « 0 tokens »"
  - n: 5
    prouve: true
    preuve: "compte rendu du sprint 110 régénéré : début 2026-12-12T13:55:50Z (commit de la fiche sœur 20261212144333111)"
  - n: 6
    prouve: true
    preuve: "pnpm gate : lint, typecheck, 2911 tests, 52 suites de scripts verts"
created: "2026-12-12"
---

# Review — 20261212143926809

## Résumé

Un point de passage pris faute de nom, antérieur à l'ouverture du sprint, ne date plus le sprint. Daté par son ouverture, le compte rendu lit les jetons des transcripts dans cette fenêtre.

## Rendus

N.A.

## Matrice de validation

Tests unitaires : verts. Gate locale : verte (2911 tests). Preuve réelle : sprint 110 daté du 12 déc. 13:55 au lieu du 9 déc. Écran : N.A., pas d'interface touchée.

## À tester

Fermer un sprint sans supervision propre et lire window.startTs dans le JSON de docs/sprints/ : il égale l'heure d'ouverture.

## Qualité

Remarque non bloquante : sans --allow-undated, un point de passage périmé mène à l'erreur « aucun checkpoint trouvé », un peu trompeuse ; close passe toujours ce drapeau. Daté par l'ouverture, le compte rendu ne compte plus les fiches livrées et renvoie au lot scellé.

## Provisioning / preview

Aucun.

## Trouvailles

N.A.
