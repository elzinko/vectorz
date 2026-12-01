---
id: "20261201142115136"
title: "Les lancements d'une session s'affichent : le board lit .supervision/runs du dépôt principal, pas du worktree"
type: bug
priority: P2
product: cop1
milestone: observabilite
version:
labels: [theme:mission-control, supervision]
status: shipped
blocked:
depends: []
pr: "local (9af92468)"
evidence: before-after
created: 2026-12-01
---

# 20261201142115136 — Les lancements d'une session s'affichent : le board lit .supervision/runs du dépôt principal

**En clair.** La page d'une session montre « non publié » pour ses lancements, alors que la donnée EXISTE : 92 runs dans `.supervision/runs/` du dépôt principal, dont ceux des sprints récents. L'app lit le `.supervision/runs` du worktree où tourne le daemon — qui est vide. Comme `.git/ezk/`, `.supervision/` vit au dépôt principal, partagé par tous les worktrees. On résout le chemin vers le principal.

**Si tu arrives frais.** Mission control n'invente rien (ADR-086), mais il ne doit pas non plus rater une donnée publiée. Les runs de supervision (lancements, chantiers) sont écrits par le runtime dans `<racine de supervision>/.supervision/runs/<run_id>/events.jsonl`. La racine est le dépôt principal. Un worktree n'a pas son propre `.supervision/` : il partage celui du principal, comme pour `.git/ezk/` (résolu par `git rev-parse --git-common-dir`).

## Contexte / Problème

`products/cop1/packages/app/src/features/board/boardProvider.ts`, `composeLive(root)` lit `join(root, '.supervision', 'runs')`. Quand `root` est un worktree (le daemon de l'aperçu tourne avec le cwd du worktree `.claude/worktrees/…`), ce dossier n'existe pas → runs et chantiers vides → la page Session et la liste Sessions affichent « non publié » / « En cours 0 ». Les 92 runs réels sont dans `/Users/elzinko/git/bacasable/vectorz/.supervision/runs/`. Même problème pour `RunHistoryService` (`RUNS_SUBDIR` sous un `watchRoot`).

## Proposition

1. Résoudre la **racine de supervision** d'un projet : si `root` est un worktree git, utiliser le dépôt principal (le worktree principal, via `git rev-parse --git-common-dir` → son parent, ou `git worktree list` → premier). Un repo normal (pas de worktree) reste `root` tel quel. Fonction pure testable, pas de surprise si git absent (repli sur `root`).
2. `composeLive` (et le chemin `RunHistoryService` / `watchRoots` s'il lit aussi `.supervision/runs`) lit `<racine de supervision>/.supervision/runs`. Rien d'autre ne change : la jointure runs↔session (`chantierAdapter`, `projectChantiers`) est déjà là.
3. Aucune donnée inventée : si le dépôt principal n'a pas de `.supervision/runs`, on reste sur « non publié ». On ne lit que des runs réels.

## Critères d'acceptation

- [x] Depuis un worktree dont le principal a des runs, `composeLive` rend les chantiers de ces runs ; un test avec un faux worktree (principal avec runs, worktree sans). — `composeLiveWorktree.test.ts`, test « depuis un worktree ».
- [x] Un repo sans worktree lit son propre `.supervision/runs` comme avant (pas de régression) ; un test. — test « solo ».
- [x] Git absent ou commande en échec → repli sur `root`, pas de plantage ; un test. — test « hors dépôt git ou plomberie illisible ».
- [x] Sur l'aperçu reconstruit, une session récente affiche ses lancements et son fil (plus « non publié ») ; capture avant / après. — voir Before / after (UI) ci-dessous.
- [x] `pnpm build` puis `npx vitest run products/cop1/packages/app` verts. — build 0, 72 fichiers / 734 tests verts.

## Before / after (UI)

Même session (« Session du 2026-11-02 — passe scout… »), daemon lancé **depuis ce worktree** (racine = worktree, registre `path: .`). Le worktree a 0 run, le principal 92.

- Avant (sans le correctif, le lecteur lit le worktree vide) : `docs/pr-evidence/20261201142115136-avant.png` — « LANCEMENTS — NON PUBLIÉ », « LE FIL — NON PUBLIÉ ».
- Après (correctif, le lecteur résout vers le principal) : `docs/pr-evidence/20261201142115136-apres.png` — « LANCEMENTS — 3 LANCEMENTS » (board:v0.24.0, board:v0.23.0, exploration-app:v0.23.0) + « LE FIL — 19 MOMENTS ».

## Comment vérifier

- `pnpm build` puis `npx vitest run products/cop1/packages/app`
- l'adresse de l'instance de mission control → Sessions → une session récente : lancements et fil affichés

## Notes / décisions

- 2026-12-01 — Trouvé au dernier tour du /goal : la donnée des lancements existe (92 runs au principal), l'app lisait le worktree vide. Même motif que `.git/ezk/` partagé. Écart du contrôle final (session Lancements/Fil) résolu par la vraie donnée, pas inventée.
- 2026-12-01 — Mode multi-sessions aligné sur l'émetteur. `SUPERVISION_PER_WORKTREE` et `SUPERVISION_MULTI_SESSION` ('1'/'true') font écrire l'émetteur par worktree (`products/mega-city/src/supervision/project-root.ts`) ; le lecteur `resolveSupervisionRoot` honore désormais la MÊME variable et ne normalise pas dans ces modes (commit « read supervision runs per worktree when the emitter does »). Le mode par défaut — le seul actif aujourd'hui — reste la normalisation vers le principal.
- **Hypothèse (relevée en revue, P1 non bloquant) :** émetteur (MCP supervision) et lecteur (daemon cop1) sont deux PROCESSUS. L'alignement suppose qu'ils voient la même valeur de `SUPERVISION_MULTI_SESSION`/`PER_WORKTREE`. En mode par défaut, aucun des deux n'a besoin de la variable (tous deux visent le principal) : sans effet aujourd'hui. Le jour où le mode multi-sessions s'active (fiche 20261117141828101), vérifier que le daemon hérite bien de cette variable, sinon il relira le principal (vide). Pendant plus large : fiche 20261201120000303 (résolution au niveau registre), portée par une autre session.
