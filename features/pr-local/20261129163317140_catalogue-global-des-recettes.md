> 🗎 Rendu de la fiche [features/20261129163317140_catalogue-global-des-recettes.md](../done/20261129163317140_catalogue-global-des-recettes.md)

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

- [x] La page existe, s'ouvre depuis Recettes et depuis l'Annuaire.
- [x] Les quatre chiffres viennent de la méthode ; cliquer un chiffre montre exactement ce nombre de cartes
  (un test compare chaque tuile à sa grille filtrée).
- [x] Le filtre « incomplètes » existe ; le compte affiché suit le filtre.
- [x] Une carte ouvre la page de la recette.
- [x] Capture avant / après jointe.

## Comment vérifier

- vue Catalogue : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Recettes → Afficher plus
- `pnpm --dir products/cop1/packages/web exec vitest run`
- Preuves d'écran : [Recettes, avant](../../docs/pr-evidence/20261129163317140/recettes-avant.png) / [après](../../docs/pr-evidence/20261129163317140/recettes-apres.png) · [catalogue](../../docs/pr-evidence/20261129163317140/catalogue.png) · [filtre incomplètes](../../docs/pr-evidence/20261129163317140/catalogue-incompletes.png)

## Notes / décisions

- 2026-11-29 — Contrôle « prête » (ezk-pm) : GO. Aucune écriture et aucune donnée neuve : `ezk recipes --json` publie déjà `comptes` et, par recette, `makes`, `ici`, `complete`. Touche `RecipesView` (comme la ligne cliquable) : à tirer après elle.

- 2026-11-29 — Fiche née du contrôle final. Priorité basse : la page Recettes du projet rend déjà le service.
2026-11-29 — Livrée. Écart assumé avec la fiche, approuvé par le pilote et la revue : les quatre tuiles se comptent sur la liste publiée, avec le même filtre que la grille, et non sur `comptes`. Sur la vraie sortie, `comptes.projet.total` vaut 0 alors que des recettes portent `ici` : lire `comptes` aurait affiché un 0 faux (dette de la méthode à traiter à part). « Afficher plus » de la page Recettes ouvre le catalogue, comme la maquette ; la recherche ou le filtre en cours ne suivent pas. Limites notées par la revue : une recette déclarée par le projet mais absente du catalogue de la méthode n'apparaît pas dans le catalogue (aucun cas aujourd'hui) ; une carte ouverte depuis le catalogue mène à la page de la recette sous Recettes, le retour ne revient pas au catalogue. Pas de bouton « Proposer une recette » : aucune commande. Les captures viennent de l'instance du pilote, qui publie 2 recettes « ici ».


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran : typecheck 0, 901 tests (après fusion de main) |
| Revue adverse | ✅ ezk-reviewer GO (tuile et grille comptées sur la même liste, prouvé par lecture et par test) |
| Before / after (UI) | [Recettes, avant](../../docs/pr-evidence/20261129163317140/recettes-avant.png) · [Recettes, après](../../docs/pr-evidence/20261129163317140/recettes-apres.png) · [catalogue](../../docs/pr-evidence/20261129163317140/catalogue.png) · [catalogue, filtre incomplètes](../../docs/pr-evidence/20261129163317140/catalogue-incompletes.png) |
