---
id: "20261201113420157"
title: "Un test confronte le registre des commandes montrées par l'écran à la source de la méthode"
type: feature
priority: P3
product: cop1
milestone: observabilite
version:
labels: [dette, test]
status: idea
blocked:
depends: []
pr:
created: 2026-12-01
---

# 20261201113420157 — Un test confronte le registre des commandes montrées par l'écran à la source de la méthode

**En clair.** `ficheGestes.method.json` liste les commandes que mission control affiche. Il est tenu à la main, non confronté à `ezk help --json` ni au texte des skills. Rien ne casse si la méthode renomme un verbe. Deux relecteurs l'ont relevé. On ajoute un test qui le garde.

## Contexte / Problème

Symptôme vécu au run « maquette totale », relevé à la rétro du 1er déc. : le registre `products/cop1/packages/web/src/board/ficheGestes.method.json` est recopié à la main. Les tests qui confrontent une commande montrée à ce registre sont tautologiques : ils ne voient pas une dérive de la méthode.

## Proposition

Un test confronte les entrées du registre à la source réelle : `ezk help --json` pour les commandes `ezk`, et les sous-commandes déclarées par chaque skill. Une commande renommée ou retirée casse le test.

## Critères d'acceptation

- [ ] Le test lit `ezk help --json` et le registre, et échoue si une commande du registre n'existe plus.
- [ ] Le test couvre les sous-commandes de skill citées par le registre.
- [ ] Une dérive simulée (un verbe renommé) fait échouer le test.

## Comment vérifier

- `pnpm --dir products/cop1/packages/web exec vitest run` (le nouveau test).

## Notes / décisions

- 2026-12-01 — Issue de la rétro du run maquette-totale (capture `docs/captures/2026-12-01-retro-run-maquette-totale.md`, proposition 4, retenue par le PO).
