---
id: "20261209213344327"
title: "Une revue se range toujours sous le numéro de sa fiche, même quand on lui donne son chemin"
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

# 20261209213344327 — Une revue se range toujours sous le numéro de sa fiche, même quand on lui donne son chemin

**En clair.** Donner le chemin d'une fiche à l'enregistrement d'une revue crée un dossier au mauvais nom, `features/reviews/features/<fichier>.md/`. Deux revues d'octobre y dorment déjà, et le run du 9 décembre les a supprimées par erreur en rangeant. L'outil accepte désormais le chemin et range toujours sous le numéro.

**Si tu arrives frais.** `ezk review emit --fiche …` écrit le compte rendu de la revue adverse dans `features/reviews/<id>-<slug>/REVIEW.md` (`src/core/revue.ts`). Le numéro (id) est l'horodatage en tête du nom de la fiche.

## Contexte / Problème

Vécu le 2026-12-09 : `ezk review emit --fiche features/20261209070145678_une-seule-page-regles.md` a écrit `features/reviews/features/20261209070145678_une-seule-page-regles.md/REVIEW.md`. Ce dossier fautif existait déjà dans la branche principale avec deux revues d'octobre (fiches 20261003011750521 et 20261005100026946). En retirant le sien, l'agent a supprimé les deux, puis les a restaurées avant l'intégration.

Origine : rétro du 2026-12-09, [capture](../docs/captures/2026-12-09-retro-run-process-et-regles.md), proposition retenue par le PO le 2026-12-09.

## Proposition

Accepter un chemin de fiche et en tirer le numéro, ou le refuser avec un message clair. Déplacer les deux revues d'octobre sous leur bon dossier `<id>-<slug>/`, puis supprimer `features/reviews/features/`.

## Critères d'acceptation

- [ ] `ezk review emit --fiche <chemin de fiche>` range la revue sous `features/reviews/<id>-<slug>/`, comme avec le numéro.
- [ ] Le dossier `features/reviews/features/` n'existe plus ; les deux revues d'octobre sont rangées sous leur numéro, contenu inchangé.
- [ ] Un test couvre l'appel avec un chemin, et les tests de mega-city sont verts.

## Comment vérifier

```bash
pnpm --dir products/mega-city test -- revue
ls features/reviews | grep -c '^features$'   # 0
```

## Notes / décisions

- 2026-12-09 : priorité P2 posée par l'agent, à confirmer par le PO.
