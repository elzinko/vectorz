---
schema: method-review@0.2
fiche: "20261201120000303"
branch: "feat/20261201120000303-dossier-principal"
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
    preuve: "resolveProjectRoot(., worktree) → dossier principal, en direct et tests 1 et 5"
  - n: 2
    prouve: true
    preuve: "tests absolu, hors git et git absent verts"
  - n: 3
    prouve: true
    preuve: "readRegistryProjects, boardProjects, resolveWatchRoots passent par resolveProjectRoot"
  - n: 4
    prouve: true
    preuve: "pnpm build exit 0 ; pnpm test 1157/1157 exit 0"
created: "2026-12-01"
---

# Review — 20261201120000303

## Résumé

Lancé depuis un worktree, le démon de mission control lit le dossier principal du projet ; un seul appel git par dossier, gardé en mémoire.

## Rendus

N.A.

## Matrice de validation

build ok · tests racine 1157/1157 · preuve de bout en bout : démon lancé d un worktree, fiche locale non vue, comptes égaux à ezk sur le dossier principal

## À tester

lancer pnpm cop1:dev depuis un worktree en retard puis comparer /api/board à ezk board show --json

## Qualité

1 NO-GO perf levé (git par requête) ; suite non bloquante : canonicaliser le dossier avant relative() pour un chemin à lien symbolique

## Provisioning / preview

aucun

## Trouvailles

N.A.
