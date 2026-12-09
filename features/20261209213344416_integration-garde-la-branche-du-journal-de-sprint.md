---
id: "20261209213344416"
title: "L'intégration d'une story garde la branche de session qui porte le journal du sprint ouvert"
type: bug
priority: P2
product: mega-city
milestone: qualite
version:
labels: [theme:outillage-methode, origine:retro-2026-12-09]
status: idea
blocked:
depends: []
pr:
evidence: none # outil de la méthode, aucun écran
created: 2026-12-09
---

# 20261209213344416 — L'intégration d'une story garde la branche de session qui porte le journal du sprint ouvert

**En clair.** Le journal du sprint ouvert est rangé sous le nom de la branche de session. L'intégration d'une story supprime cette branche, parce qu'elle la voit absorbée. Au run du 9 décembre, il a fallu la recréer à la main avant chaque clôture. L'intégration la garde désormais.

**Si tu arrives frais.** Le journal de sprint vit hors du dépôt, dans `<git-common-dir>/ezk/sprints/<branche>.md`. `ezk forge integrate` intègre une branche sur la branche principale, puis supprime les branches absorbées (`prune_absorbed_branches`, `skills/ezk-pr/scripts/ship-merge.sh`).

## Contexte / Problème

Vécu le 2026-12-09, aux trois sprints du run : après `ezk forge integrate`, la branche `claude/awesome-wiles-fbbedd` a disparu. `sprint.sh close` cherche son journal sous ce nom. L'agent l'a recréée par `git switch -c claude/awesome-wiles-fbbedd main` avant chaque clôture, et l'a noté dans le journal.

Origine : rétro du 2026-12-09, [capture](../docs/captures/2026-12-09-retro-run-process-et-regles.md), proposition retenue par le PO le 2026-12-09.

## Proposition

Ajouter aux branches protégées du nettoyage celle qui porte un journal de sprint ouvert (`Statut: en cours`). Une branche sans journal ouvert reste nettoyée comme avant.

## Critères d'acceptation

- [ ] Après `ezk forge integrate`, une branche qui porte un journal de sprint ouvert existe toujours.
- [ ] Une branche absorbée sans journal ouvert est toujours supprimée.
- [ ] Un test de script couvre les deux cas, et les tests de mega-city sont verts.

## Comment vérifier

```bash
pnpm --dir products/mega-city test:scripts
```

- Ouvrir un sprint, intégrer une story, puis lancer `sprint.sh close` sans recréer la branche : la clôture trouve son journal.

## Notes / décisions

- 2026-12-09 : priorité P2 posée par l'agent, à confirmer par le PO.
