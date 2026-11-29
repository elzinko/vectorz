---
id: "20261129163317140"
title: "Le catalogue des recettes a sa page, avec ses chiffres et ses cartes"
type: feature
priority: P3
product: cop1
milestone: board
version:
labels: [theme:mission-control, recettes]
status: ready
blocked:
depends: ["20261114131616451", "20261126170000115"]
pr:
evidence: before-after
created: 2026-11-29
---

# 20261129163317140 — Le catalogue des recettes a sa page, avec ses chiffres et ses cartes

**En clair.** La maquette a deux pages : les recettes du projet, et le catalogue complet de la méthode. L'app
n'a que la première, qui mêle les deux. On ajoute la page du catalogue : quatre tuiles de chiffres, des
cartes en grille, un filtre « incomplètes ».

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Un bouton n'existe que si une commande de la
méthode aboutit. La maquette du PO est la référence d'écran : mêmes blocs, même ordre, mêmes formes.

## Contexte / Problème

Dans la maquette, « Afficher plus » de la page Recettes mène au catalogue. Il montre quatre chiffres (prêtes,
brouillons, incomplètes, implémentées ici), une grille de cartes avec « fabrique : … », et quatre filtres
(toutes, prêtes d'abord, utilisées ici, incomplètes). L'app affiche une ligne de texte pour les chiffres et
n'a pas de filtre « incomplètes ». La méthode publie déjà tous ces comptes (`ezk recipes --json`, bloc
`comptes`).

## Proposition

1. Une page « Catalogue des recettes », ouverte par « Afficher plus » de la page Recettes et depuis
   l'Annuaire.
2. Quatre tuiles de chiffres lues dans `comptes` : prêtes, brouillons et incomplètes viennent de
   `comptes.catalogue`, « implémentées ici » de `comptes.projet.total`. Chaque tuile filtre la grille sur ce
   qu'elle compte (champs `status`, `complete` et `ici` de chaque recette).
3. Des cartes en grille : titre, « fabrique », pastilles « ici » et « source manquante ». Une carte ouvre la
   page de la recette.
4. Les filtres de la maquette, dont « incomplètes ».
5. « Proposer une recette » n'est pas offert : c'est une compétence de chat, pas une commande vérifiable.

## Critères d'acceptation

- [ ] La page existe, s'ouvre depuis Recettes et depuis l'Annuaire.
- [ ] Les quatre chiffres viennent de la méthode ; cliquer un chiffre montre exactement ce nombre de cartes
  (un test compare chaque tuile à sa grille filtrée).
- [ ] Le filtre « incomplètes » existe ; le compte affiché suit le filtre.
- [ ] Une carte ouvre la page de la recette.
- [ ] Capture avant / après jointe.

## Comment vérifier

- vue Catalogue : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Recettes → Afficher plus
- `pnpm --dir products/cop1/packages/web exec vitest run`

## Notes / décisions

- 2026-11-29 — Contrôle « prête » (ezk-pm) : GO. Aucune écriture et aucune donnée neuve : `ezk recipes --json` publie déjà `comptes` et, par recette, `makes`, `ici`, `complete`. Touche `RecipesView` (comme la ligne cliquable) : à tirer après elle.

- 2026-11-29 — Fiche née du contrôle final. Priorité basse : la page Recettes du projet rend déjà le service.
