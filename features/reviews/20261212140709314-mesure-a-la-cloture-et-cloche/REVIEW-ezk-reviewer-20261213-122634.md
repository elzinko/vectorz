---
schema: method-review@0.2
fiche: "20261212140709314"
branch: "feat/20261212140709314-mesure-a-la-cloture-et-cloche"
product: "mega-city"
method:
  name: "ezk-sprint"
  version: "0.1.0"
status: changes-requested
verdict: NO-GO
relecteur: "ezk-reviewer"
date: "2026-12-13"
criteres:
  - n: 1
    prouve: true
    preuve: "S29 : un commit de 3 fichiers, ecoule 1, checkout propre"
  - n: 2
    prouve: true
    preuve: "trio vert, mais option sans valeur qui boucle et destination en double qui perd un document (2 P1)"
  - n: 3
    prouve: true
    preuve: "S30 : absent, erreur, hors delai"
  - n: 4
    prouve: true
    preuve: "vitest cible 109/109, etape 1 et section 6 verifiees"
  - n: 5
    prouve: true
    preuve: "bout en bout jetable : alerte, silence le jour du verdict, close, releve illisible"
  - n: 6
    prouve: true
    preuve: "ezkNowSource 9/9, aucun fichier web hors tests"
created: "2026-12-13"
---

# Review — 20261212140709314

## Résumé

NO-GO : 6 criteres prouves, mais 2 P1 dans commit-doc-via-worktree.sh (option sans valeur qui boucle sans fin, destination en double qui perd un document en silence) et 5 P2.

## Rendus

N.A.

## Matrice de validation

gate locale : lint, typecheck, vitest 3109/3109, test:scripts 52 suites ; app cop1 755/755 ; before/after cloche docs/pr-evidence/20261212140709314

## À tester

corriger les 2 P1 avec leur test, puis revoir le delta

## Qualité

N.A.

## Provisioning / preview

worktree sprint-1-fin-afadc2 : pnpm install, pnpm build ; projet jetable essai pour le bout en bout et la cloche

## Trouvailles

N.A.
