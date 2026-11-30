> 🗎 Rendu de la fiche [features/20261129191417470_menus-de-filtre-se-ferment-version-triee.md](../done/20261129191417470_menus-de-filtre-se-ferment-version-triee.md)

# 20261129191417470 — Les menus de filtre des Fiches se ferment, et le menu Version se trie par version

**En clair.** Sur la page Fiches, un menu de filtre reste ouvert après un choix, et deux menus ouverts se
chevauchent. Le menu Version range ses versions comme du texte : v0.19.0, puis v0.2.0. On ferme les menus au
bon moment, et on trie les versions de la plus récente à la plus ancienne.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. La maquette du PO est la référence d'écran :
mêmes blocs, même ordre, mêmes formes.

## Contexte / Problème

Relevé du contrôle final du 29 novembre, vérifié dans le code :

- `FilterMenu` ne se ferme ni après un choix, ni au clic ailleurs. Deux menus ouverts se chevauchent.
- Le menu Version est trié par ordre alphabétique (`filterOptions`) : v0.19.0, v0.2.0, v0.20.0.

Cette fiche a été coupée de
[La vue Colonnes des Fiches garde la recherche, les filtres et le titre de la Liste](../done/20261129175146804_colonnes-des-fiches-gardent-les-filtres.md),
trop grosse pour une story.

## Proposition

1. **Un menu de filtre se ferme** après un choix, au clic ailleurs et à la touche Échap. Un seul menu est
   ouvert à la fois.
2. **Le menu Version va de la plus récente à la plus ancienne**, en ordre de version ; « sans version » à la
   fin. La fonction de comparaison existe déjà (`svCmp`, `helpers.ts`).
3. Les autres menus gardent leur ordre.

## Critères d'acceptation

- [x] Un menu de filtre se ferme après un choix, au clic ailleurs et à Échap. Un test le vérifie pour chaque cas.
- [x] Ouvrir un second menu ferme le premier. Un test le vérifie.
- [x] Le menu Version liste v0.23.0 avant v0.9.0, et v0.9.0 avant v0.2.0 ; « sans version » est en dernier.
  Un test le vérifie.
- [x] Un filtre déjà posé reste posé quand son menu se ferme ; le compte de résultats ne change pas.
- [x] Capture avant / après jointe du menu Version ouvert.

## Comment vérifier

- vue Fiches : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Fiches → menu « Version »
- `pnpm --dir products/cop1/packages/web exec vitest run`
- Preuves d'écran : menu Version [avant](../../docs/pr-evidence/20261129191417470/menu-version-avant.png) / [après](../../docs/pr-evidence/20261129191417470/menu-version-apres.png) · deux menus ouverts [avant](../../docs/pr-evidence/20261129191417470/deux-menus-avant.png) / [après](../../docs/pr-evidence/20261129191417470/deux-menus-apres.png)

## Notes / décisions

- 2026-11-29 — Née de la coupe de la fiche Colonnes au contrôle « prête » (ezk-pm). Elle touche
  `FichesView.tsx` : ne jamais la construire en même temps que la fiche Colonnes.
2026-11-29 — Livrée. Un mécanisme commun de fermeture, `useDismiss`, sert aux menus de filtre des Fiches et au menu de la page Objectifs. À CONFIRMER PAR LE PO : ces menus acceptent plusieurs choix, et se ferment après chaque choix comme la fiche le demande ; pour cocher deux versions, il faut rouvrir le menu ; le garder ouvert pendant les choix tient en une ligne. Notés par la revue, sans bloquer : le focus clavier ne revient pas sur le bouton du menu après Échap ; un clic sur une ligne de fiche ferme le menu ET ouvre la fiche d'un seul geste.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran : typecheck 0, tests verts (voir le journal du sprint) |
| Revue adverse | ✅ ezk-reviewer GO (l'écouteur d'Échap ne prend rien aux autres : vérifié par test) |
| Before / after (UI) | [menu Version, avant](../../docs/pr-evidence/20261129191417470/menu-version-avant.png) · [après](../../docs/pr-evidence/20261129191417470/menu-version-apres.png) · [deux menus, avant](../../docs/pr-evidence/20261129191417470/deux-menus-avant.png) · [après](../../docs/pr-evidence/20261129191417470/deux-menus-apres.png) |
