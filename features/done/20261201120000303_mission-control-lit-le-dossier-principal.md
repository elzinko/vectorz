---
id: "20261201120000303"
title: Lancé depuis un worktree, mission control lit quand même le dossier principal du projet
type: bug
priority: P1
product: cop1
milestone: donnees-justes
version:
labels: [theme:mission-control]
status: shipped
pr: "local (2c4078f3)"
evidence: none # correctif du serveur ; l'effet se lit dans les chiffres, pas dans la mise en page
created: 2026-12-01
---

# 20261201120000303 — Lancé depuis un worktree, mission control lit le dossier principal

**En clair.** Le registre de supervision déclare vectorz avec le chemin `.` : « le dossier où se
trouve ce registre ». Quand mission control est lancé depuis un worktree de session, ce dossier est le
worktree, pas le projet. L'écran montre alors les fiches d'une branche en retard. Constaté le
2026-12-01 à 12 h 53 : la méthode publie 10 fiches prêtes, l'écran en montre 2. On fait lire le
dossier principal du dépôt, quel que soit le worktree d'où l'on lance.

**Si tu arrives frais.** Un worktree est une deuxième copie de travail d'un même dépôt git, sur une
autre branche. Chaque session Claude Code en a souvent un (`.claude/worktrees/<nom>`). Le serveur de
mission control (le démon, `products/cop1/packages/app`) trouve ses projets dans
`supervision.registry.yaml`.

## Contexte / Problème

- `supervision.registry.yaml` (racine de vectorz) : `- id: vectorz, path: .`.
- `resolveWatchRoots` et deux autres endroits de `DaemonService.ts` (lignes ~394 et ~484) résolvent
  un chemin relatif contre le dossier du registre (`registry.ts:94-96`).
- L'instance du PO tourne depuis `.claude/worktrees/ezk-product-build-autonomy-060fc6`, deux commits
  derrière `main`. `/api/board` y donne `ready: 2, wip: 1` pour vectorz ; `ezk board show --json` sur le
  dossier principal donne `ready: 10` (2026-12-01, 12 h 53).
- C'est le piège « 2 recettes au lieu de 3 » du 2026-11-04, jamais corrigé à la source.
- La méthode, elle, ramène déjà ses journaux de supervision au dossier principal
  (`products/mega-city/src/supervision/project-root.ts`, hors `SUPERVISION_MULTI_SESSION`).

## Valeur

Le PO lit mission control depuis l'instance qu'une session a lancée. Tant que le dossier dépend du
lieu de lancement, aucun chiffre n'est sûr. C'est la première condition de « Mission control dit
vrai ».

## Proposition

- Une seule fonction résout la racine d'un projet du registre. Un chemin relatif se résout contre le
  dossier du registre, puis, s'il tombe dans un worktree lié, remonte au dossier principal du dépôt
  (`git rev-parse --path-format=absolute --git-common-dir`, puis son parent).
- Les trois endroits du démon utilisent cette fonction.
- Un chemin absolu reste tel quel. Un dossier hors git reste tel quel.

## Critères d'acceptation

- [x] Un registre `path: .` lu depuis un worktree lié donne la racine du dossier principal ; un test
  le prouve sur un dépôt git jetable avec un worktree.
- [x] Un chemin absolu, et un dossier hors git, gardent leur valeur ; un test chacun.
- [x] Les trois endroits de `DaemonService.ts` passent par la même fonction.
- [x] `pnpm build` puis `pnpm test` à la racine sont verts.

## Comment vérifier

- `pnpm test -- registry` : les trois tests passent.
- Lancer `pnpm cop1:dev` depuis un worktree en retard : `/api/board` donne les mêmes comptes que
  `ezk board show --json` lancé dans le dossier principal.

## Notes

- Fiche créée et groomée le 2026-12-01 par le run /goal du PO, sur un écart vu en direct. Quatre
  critères, une surface (le serveur) : tient dans un sprint.
- 2026-12-01 — Revue adverse : un NO-GO (git relancé à chaque requête), corrigé par un appel unique gardé en mémoire, puis GO. Suite non bloquante : canonicaliser le dossier (`realpathSync`) avant `relative()`, pour un chemin de registre qui passe par un lien symbolique.
