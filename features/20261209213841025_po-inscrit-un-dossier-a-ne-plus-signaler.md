---
id: "20261209213841025"
title: "Le PO inscrit une fois dans la config un dossier de travail que le portier ne signale plus"
type: feature
priority: P3
product: mega-city
milestone: qualite
version:
labels: [theme:outillage-methode, origine:retro-2026-12-01, origine:retro-2026-12-09]
status: idea
blocked:
depends: ["20261128120000208"]
pr:
evidence: none # outil de la méthode, aucun écran
created: 2026-12-09
---

# 20261209213841025 — Le PO inscrit une fois dans la config un dossier de travail que le portier ne signale plus

**En clair.** Certains dossiers de travail restent des semaines sur le poste, sans risque pour les runs : un dossier Dependabot, un vieux brouillon. Le portier les signale à chaque run. Avec cette fiche, le PO inscrit une fois un tel dossier dans la config du projet, et le portier ne le signale plus, d'un run à l'autre.

**Si tu arrives frais.** Le portier (`skills/ezk-sprint/scripts/check.sh`) alerte à l'ouverture d'un sprint sur les dossiers de travail voisins. La config du projet est `.vectorz/config.yml`. La fiche « Le portier retient un passage outre » (20261128120000208) couvre la mémoire d'un accord dans une même session ; celle-ci couvre la décision qui dure au-delà.

## Contexte / Problème

Le 1er décembre, le dossier Dependabot laissé depuis le 25 novembre a bloqué une ouverture, alors que le PO l'avait déjà accordé le 28 novembre. Le 9 décembre, le dossier `ezk-product-build-autonomy-060fc6`, brouillon d'une fiche déjà intégrée, a été signalé aux trois ouvertures. Rien ne permet de dire une fois pour toutes « ce dossier-là, ignore-le ».

Origine : proposition 1 de la [rétro du 1er décembre](../docs/captures/2026-12-01-retro-run-donnees-justes.md), retenue par le PO ; découpée de la fiche 20261128120000208 au groom du 2026-12-09.

## Valeur

Le PO tranche une fois pour un dossier durable, au lieu d'une fois par run.

## Proposition

Une liste de dossiers à ne plus signaler dans `.vectorz/config.yml`, écrite par le PO. Le portier la lit et ignore ces dossiers avec la raison « écarté par le PO ». Retiré de la liste, un dossier est de nouveau signalé.

## Critères d'acceptation

- [ ] Un dossier inscrit par le PO dans `.vectorz/config.yml` ne déclenche plus d'alerte ; le portier l'affiche comme ignoré, avec sa raison.
- [ ] Retiré de la config, ce dossier redéclenche une alerte.
- [ ] Le portier lit la liste, il ne l'écrit jamais.
- [ ] `ezk config show` affiche la liste ; les tests de scripts du portier sont verts.

## Comment vérifier

```bash
pnpm --dir products/mega-city test:scripts
ezk --root "$(git rev-parse --show-toplevel)" config show
```

## Hors périmètre

- Écrire la décision à la place du PO.

## Notes / décisions

- 2026-12-09 — Découpée de la fiche 20261128120000208 au groom demandé par le PO. P3, comme la fiche d'origine.
