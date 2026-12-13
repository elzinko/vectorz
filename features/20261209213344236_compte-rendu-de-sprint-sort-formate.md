---
id: "20261209213344236"
title: "Le compte rendu JSON d'une clôture de sprint sort déjà formaté pour le lint"
type: bug
priority: P1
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

Revécu le 2026-12-13, deux fois de suite. Les clôtures des sprints 114 et 115 ont chacune laissé
`pnpm lint` rouge sur `main`. La gate de la story suivante est tombée dès le lint, sur des fichiers
qu'elle ne touchait pas. Corrigé à la main par les commits e2a545e6 (fondu dans caf93080) et b6012466.

Depuis le sprint 114, la clôture range un second JSON : le relevé du mesureur,
`docs/mesures/<date>-<heure>-cloture-<slug>.json`. Il a le même défaut, en pire : il est écrit avec
un seul espace d'indentation (`texteDeReleve`, `src/io/mesure-releves.ts:60`), alors que biome en
attend deux. Ce fichier-là casse le lint à chaque clôture, tableaux courts ou pas.

Origine : rétro du 2026-12-09, [capture](../docs/captures/2026-12-09-retro-run-process-et-regles.md), proposition retenue par le PO le 2026-12-09.

## Proposition

Écrire les deux JSON de la clôture au format que biome attend : le compte rendu
(`bin/sprint-report.ts:117`) et le relevé du mesureur (`src/io/mesure-releves.ts:60`). Par exemple, passer le fichier écrit par le formateur du dépôt avant le commit, ou produire le même rendu que lui. Ne pas exclure le dossier du lint : le défaut serait caché, pas corrigé.

## Critères d'acceptation

- [ ] Un compte rendu écrit par la clôture passe `pnpm lint` sans retouche, tableaux courts compris.
- [ ] Un relevé écrit par `ezk mesure check --write` passe `pnpm lint` sans retouche.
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
- 2026-12-13 : symptôme revécu aux sprints 114 et 115, et second fichier fautif trouvé (le relevé du
  mesureur). Le PO a demandé une fiche pour cette cause ; celle-ci existait déjà, elle est enrichie au
  lieu d'être doublée. Priorité inchangée. À noter pour le PO : le défaut frappe désormais à **chaque**
  clôture, ce qui plaide pour une remontée.
- 2026-12-13 : à la question « On crée une fiche pour corriger la clôture ? », relayée par la session
  pilote, le PO a répondu « Oui, P1 (Recommandé) ». L'anti-doublon a retrouvé cette fiche : elle passe
  en P1 au lieu d'être doublée. Statut inchangé (idée).
