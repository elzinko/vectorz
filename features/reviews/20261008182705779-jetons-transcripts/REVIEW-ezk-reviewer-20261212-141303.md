---
schema: method-review@0.2
fiche: "20261008182705779"
branch: "feat/20261008182705779-jetons-transcripts"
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
    preuve: "analyze.test.ts : chemin .claude/worktrees → dossier réel ; transcriptSource.test.ts retrouve un vrai dossier sur disque"
  - n: 2
    prouve: true
    preuve: "compte rendu calculé sur la vraie session : 0 jeton avant, 5 804 159 après"
  - n: 3
    prouve: true
    preuve: "collect.test.ts et tokens.test.ts : note « aucun transcript dans <dossier> »"
  - n: 4
    prouve: true
    preuve: "pnpm gate : lint, typecheck, 2902 tests, 52 suites de scripts verts"
created: "2026-12-12"
---

# Review — 20261008182705779

## Résumé

Le nom du dossier des transcripts garde maintenant seulement lettres, chiffres et tirets, comme Claude Code. Les sessions de worktree sont retrouvées, et la note nomme le dossier cherché quand rien n'y est.

## Rendus

N.A.

## Matrice de validation

Tests unitaires : verts. Gate locale : verte (2902 tests). Preuve réelle : 0 → 5,8 M jetons. Écran : N.A., pas d'interface touchée.

## À tester

Fermer un sprint dans un worktree et lire tokens.totalTokens dans le JSON de docs/sprints/.

## Qualité

Deux remarques mineures non bloquantes : le chemin Windows est figé par le test sans vérification réelle ; describeSource est appelé même quand des relevés existent.

## Provisioning / preview

Aucun.

## Trouvailles

N.A.
