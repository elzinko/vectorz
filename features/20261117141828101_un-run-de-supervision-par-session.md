---
id: "20261117141828101"
title: "Deux sessions qui pilotent le même dépôt ouvrent chacune leur run de supervision"
type: feature
priority: P2
product: mega-city
milestone: donnees-justes
version:
labels: [supervision, sessions-paralleles]
status: ready
blocked:
pr:
evidence: none # le journal de supervision, aucun écran modifié
created: 2026-11-17
---

# 20261117141828101 — Deux sessions qui pilotent le même dépôt ouvrent chacune leur run de supervision

**En clair.** Le 17 novembre, la seconde session qui pilotait vectorz n'a pas pu ouvrir son run de
supervision : le serveur a répondu qu'un run était déjà ouvert, celui de la session voisine. Ses sprints
n'ont donc ni point de passage ni datation : leur compte rendu dit « non daté », et leur durée et leurs
jetons ne sont pas mesurés. Chaque session ouvre désormais son propre run, même sur un dépôt partagé.

**Si tu arrives frais.** Le serveur MCP `supervision` écrit le journal d'un run (`run_start`,
`gate_reached`…). Le compte rendu de sprint se date grâce au point `sprint-<slug>-checkpoint` de ce
journal (ADR-0068). ADR-079 a séparé le run de la session et posé un journal par worktree.

## Contexte / Problème

- Réponse vue le 17 novembre, depuis le worktree `objectifs-publies` : `run_start refusé : un run est
  déjà ouvert (run_id=2026-11-17T11-47-24-011Z-5bd4f370) · Méthode bloquante : ezk-sprint@a0db1a59`.
- Ce run appartenait à la session voisine, dans un autre worktree.
- Le compte rendu `docs/sprints/2026-11-17-sprint-mission-control-lit-les-objectifs-et-les-version.md`
  est sorti non daté.

## Cause trouvée (groom du 17 novembre, 17 h 20)

- Le `.mcp.json` du dossier principal lance le serveur `supervision` avec
  `SUPERVISION_PROJECT_ROOT=/Users/elzinko/git/bacasable/vectorz`, sans `SUPERVISION_MULTI_SESSION`.
- `resolveSupervisionRoot` (`products/mega-city/src/supervision/project-root.ts:166-184`) prend alors
  cette racine explicite comme base. Le mode multi-sessions (ADR-079 §D5) ne fait que sauter la
  normalisation vers l'arbre principal : avec une racine explicite, la base reste le dossier principal.
- Toutes les sessions écrivent donc dans le même `.supervision/runs/`, et `run_start` refuse le second
  run (`products/mega-city/src/supervision/runtime.ts:300`).

## Valeur

Le 2026-12-01, trois sessions travaillaient en même temps sur vectorz (vectorz, samplerz, « pilote »). Sans run par session, les sprints parallèles sortent non datés : mission control affiche « non mesuré » pour leur durée. C'est une donnée manquante que la méthode pourrait fournir.

## Proposition

1. En mode multi-sessions, la base est le worktree de la session, même quand `SUPERVISION_PROJECT_ROOT`
   désigne le dépôt : la racine explicite dit **quel dépôt**, pas **quel worktree**.
2. `ezk supervision link` écrit `SUPERVISION_MULTI_SESSION=1` dans l'entrée qu'il pose. Changer le
   `.mcp.json` existant de vectorz reste un geste du PO : il touche toutes les sessions du dépôt.

## Critères d'acceptation

- [ ] En mode multi-sessions, deux `run_start` depuis deux worktrees du même dépôt, avec la même
      `SUPERVISION_PROJECT_ROOT`, sont acceptés et donnent deux `run_id`.
- [ ] `run_finished` d'une session ne ferme jamais le run de l'autre.
- [ ] Le compte rendu d'un sprint joué en parallèle d'une autre session est daté.

## Comment vérifier

```bash
pnpm --dir products/mega-city test -- src/supervision   # le cas « deux worktrees, deux runs » est vert
```

## Notes / décisions

- 2026-11-17 — groomée par le run autonome : cause localisée en lecture seule, rien de modifié dans la
  configuration. Reste `idea` : la proposition 2 attend l'accord du PO sur le `.mcp.json`.

- Origine : [rétro du 17 novembre, deux pilotes sur un dépôt](../docs/captures/2026-11-17-retro-sprint-objectifs-versions-deux-pilotes.md), proposition P2.
- Priorité P2 tranchée par ezk-pm le 17 novembre, par délégation du PO.
- Voisine : [L'émetteur nomme la session et dérive la clé de chantier](20261114131612388_session-nommee-cle-de-chantier-derivee.md).
- 2026-12-01 — Groomée en autonomie (run /goal du PO). Cause déjà trouvée le 17 novembre (`project-root.ts`). Trois critères, une surface (le serveur de supervision) : tient dans un sprint. Le changement du `.mcp.json` de vectorz reste un geste du PO, hors fiche.
