---
id: "20261212113227265"
title: "BACKLOG.md ne montre que les fiches à faire ; les fiches closes ont leur propre index"
type: feature
priority: P1
product: mega-city
milestone:
labels: [backlog]
status: idea
blocked:
pr:
evidence: none # index markdown généré, pas d'écran
created: 2026-12-12
---

# 20261212113227265 — BACKLOG.md ne montre que les fiches à faire

## En clair

`features/BACKLOG.md` est devenu illisible : sur 608 lignes de tableau, 603 sont des fiches déjà
closes. Cette fiche coupe l'index en deux. `BACKLOG.md` ne garde que les fiches à faire, rangées par
état. Les fiches closes vont dans un second index, `features/done/HISTORY.md`. Les deux sont
régénérés par la méthode depuis les fiches : rien à éditer à la main, rien de nouveau à stocker.

## Contexte / Problème

- **Le symptôme, daté.** Le 2026-12-12, le PO : « BACKLOG.md est devenu illisible pour moi car trop
  gros ».
- **Les chiffres du jour.** 767 lignes, 209 Ko. Le tableau principal compte 608 lignes : 518 livrées,
  66 remplacées, 15 découpées, 4 fusionnées, 5 prêtes. Les 136 idées arrivent ensuite, ligne 621.
  Les 5 fiches tirables sont noyées sous l'historique.
- **L'historique a déjà son dossier.** Une fiche close part dans `features/done/` (`ezk backlog ship`,
  `ezk backlog apply`). Seul l'index mélange encore les deux.

## Valeur

Le PO pilote depuis cet index. Ouvert, il doit répondre en un coup d'œil : qu'est-ce qui est prêt,
qu'est-ce qui attend un groom, qu'est-ce qui est bloqué. L'historique reste consultable, mais ailleurs.

## Proposition

Un générateur, deux sorties, une seule source (le front-matter des fiches) :

```
features/BACKLOG.md          les fiches à faire
  1. Prêtes, dans l'ordre du plan
  2. Idées, par priorité (P0 → P3)
  3. Bloquées, avec leur raison
  4. Parkées : leur nombre, et un lien vers leur liste
features/done/HISTORY.md     les fiches closes
  par statut (livrée, remplacée, découpée, fusionnée),
  les plus récentes d'abord, avec leur référence de clôture (champ pr:)
```

Chaque ligne : l'id en lien vers la fiche, le titre en clair, la priorité. `regen-backlog.sh` écrit les
deux fichiers ; `HISTORY.md` est ignoré par git, comme `BACKLOG.md` (ADR-0075).

## Critères d'acceptation

- [ ] `BACKLOG.md` ne contient aucune fiche close (livrée, remplacée, découpée, fusionnée).
- [ ] Chaque fiche à faire y apparaît une fois, dans la section de son état, id en lien et titre en clair.
- [ ] `features/done/HISTORY.md` liste chaque fiche close une fois, avec sa référence de clôture ; ses
      liens sont relatifs à `features/done/`.
- [ ] Chaque section dit son nombre de fiches, tiré de la même source que sa liste.
- [ ] Les lecteurs actuels de `BACKLOG.md` marchent toujours (voir Notes) ; `test-regen-backlog.sh`
      couvre les deux sorties.

## Comment vérifier

```bash
bash products/mega-city/bin/regen-backlog.sh .
grep -cE "✅|🗑️|🧩|🔀" features/BACKLOG.md     # attendu : 0
bash products/mega-city/bin/test-regen-backlog.sh
```

## Notes / décisions

- 2026-12-12 — Créée à la demande du PO, qui proposait lui-même « un BACKLOG.md recomposable » et un
  répertoire d'historique. Le répertoire existe déjà (`done/`) : seul l'index change.
- Priorité P1 posée par l'agent : à confirmer par le PO.
- Lecteurs de `BACKLOG.md` à vérifier au build (grep du 2026-12-12) : `bin/ship-fiche.ts`,
  `bin/views-regen.ts`, `bin/backlog-apply.ts`, `bin/check-links.sh`, `bin/portfolio.sh`,
  `skills/ezk-archive/scripts/check.sh`, `skills/ezk-backlog/init.sh`,
  `skills/ezk-backlog/scripts/check-layout-version.sh`.
- Le gabarit du README de `features/` décrit l'index : à mettre à jour avec lui.
