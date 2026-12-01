---
schema: method-review@0.2
fiche: "20261201142115136"
branch: "feat/20261201142115136-lecteur-supervision-principal"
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
    preuve: "test depuis un worktree"
  - n: 2
    prouve: true
    preuve: "test solo"
  - n: 3
    prouve: true
    preuve: "test hors depot git"
  - n: 4
    prouve: true
    preuve: "captures avant/apres verifiees sur piece + API 3/3 chantiers en defaut, 0/0 en par-worktree"
  - n: 5
    prouve: true
    preuve: "build 0, 72 fichiers/734 tests verts"
created: "2026-12-01"
---

# Review — 20261201142115136

## Résumé

GO. Correctness et tests solides (test capable d'echouer sans le fix, deux directions prouvees : worktree->principal ET par-worktree->worktree), zero regression sur le mode par defaut (seul actif aujourd'hui), preuve d'integration end-to-end fournie et verifiee (captures avant/apres sur l'apercu reel lance depuis un worktree, donnees reelles, conforme ADR-086).

## Rendus

N.A.

## Matrice de validation

build=0 ; vitest app=72 fichiers/734 verts ; e2e=apercu verifie a la main (captures avant/apres docs/pr-evidence/20261201142115136-{avant,apres}.png)

## À tester

pnpm build puis npx vitest run products/cop1/packages/app ; daemon cop1 depuis un worktree -> Sessions -> session recente : LANCEMENTS et LE FIL affiches (plus 'non publie')

## Qualité

P1 non bloquant : couplage env cross-process emetteur<->lecteur (sans effet en mode defaut). P2 : parite composeLive (racine unique) vs RunHistoryService (tous worktrees) en multi-session ; lecteur ne realpath pas comme l'emetteur. Tous traces dans la fiche comme hypotheses non bloquantes.

## Provisioning / preview

aucun ; flux local github:false

## Trouvailles

N.A.
