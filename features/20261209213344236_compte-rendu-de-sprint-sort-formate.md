---
id: "20261209213344236"
title: "Le compte rendu JSON d'une clôture de sprint sort déjà formaté pour le lint"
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

# 20261209213344236 — Le compte rendu JSON d'une clôture de sprint sort déjà formaté pour le lint

**En clair.** Chaque clôture de sprint écrit un compte rendu JSON que le lint du dépôt refuse. Le run du 9 décembre a dû ajouter deux commits de formatage à part. La clôture écrit désormais un JSON que le lint accepte tel quel.

**Si tu arrives frais.** La clôture de sprint (`sprint.sh close`) écrit `docs/sprints/<date>-sprint-<slug>.json` et le committe sur la branche principale. Le lint du dépôt (`pnpm lint`) passe tous les fichiers par biome.

## Contexte / Problème

Vécu le 2026-12-09 : après les clôtures des sprints 107 et 108, `pnpm lint` est rouge. Biome veut un tableau court sur une seule ligne (`"ids": ["2026…"]`), alors que l'écriture actuelle (`JSON.stringify(report, null, 2)`, `bin/sprint-report.ts:117`) le déplie sur trois lignes. Corrigé à la main par les commits 43d15745 et 1ba78c14.

Origine : rétro du 2026-12-09, [capture](../docs/captures/2026-12-09-retro-run-process-et-regles.md), proposition retenue par le PO le 2026-12-09.

## Proposition

Écrire le JSON au format que biome attend. Par exemple, passer le fichier écrit par le formateur du dépôt avant le commit, ou produire le même rendu que lui. Ne pas exclure le dossier du lint : le défaut serait caché, pas corrigé.

## Critères d'acceptation

- [ ] Un compte rendu écrit par la clôture passe `pnpm lint` sans retouche, tableaux courts compris.
- [ ] Un test couvre un rapport avec un tableau d'une seule fiche et vérifie que biome l'accepte tel quel.
- [ ] Les tests de mega-city sont verts.

## Comment vérifier

```bash
pnpm --dir products/mega-city test -- sprint-report
pnpm lint
```

- Clôturer un sprint d'une seule story, puis lancer `pnpm lint` : vert, sans commit de formatage.

## Notes / décisions

- 2026-12-09 : priorité P2 posée par l'agent, à confirmer par le PO.
