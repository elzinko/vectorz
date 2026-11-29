> 🗎 Rendu de la fiche [features/20261128124923448_pages-projets-fiches-sprints-recettes-a-l-image-de-la-maquette.md](../done/20261128124923448_pages-projets-fiches-sprints-recettes-a-l-image-de-la-maquette.md)

# 20261128124923448 — Projets, Fiches, Sprints et Recettes sont mis en page comme dans la maquette

**En clair.** Sur quatre pages très regardées, la mise en page de l'app s'écarte de la maquette : Projets,
Fiches, Sprints et Recettes. On les reprend une par une, en posant l'app à côté de la maquette, jusqu'à ce
que l'œil ne voie plus de différence de forme.

**Si tu arrives frais.** Mission control est l'écran de cop1. La maquette est la référence d'écran du PO : un canevas de 29 pages, relu par lui en novembre. Son « design system », ce sont ses règles d'habillage communes : polices, couleurs, pastilles, boutons, tableaux, cartes.
Le canevas de la maquette : https://claude.ai/artifact/Q6UFuLx4BoCon1CLNrmcTP (pages `project/*.dc.html`, chacune avec sa feuille de style).

## Contexte / Problème

Retour du PO du 28 novembre : « dans sprint il y a pas mal de différences », « recettes sont différents, je
préfère la maquette », « dans des tableaux (fiches) on a des vignettes et boutons plus jolis ». Le socle
commun est repris par la fiche sœur « Mission control reprend l'habillage de la maquette ». Il reste la mise
en page de chaque page.

## Proposition

Pour chaque page, on compare l'app à la maquette, bloc par bloc, et on corrige l'ordre, l'alignement, les
espacements et les libellés. Les données restent celles que la méthode publie.

1. **Projets** : la carte d'un projet et ses tuiles comme dans la maquette.
2. **Fiches** : la barre de filtres, les colonnes, les pastilles d'étape, de priorité, d'objectif, de version
   et de blocage, les pouces, le bouton « Groomer », le menu de ligne.
3. **Sprints** : la ligne d'un sprint (pastille « sprint », titre, date, durée, fiches et session en liens,
   pastille de rétro, pastille d'état), les filtres, « Afficher plus » au centre et le compteur à droite.
   La page d'un sprint : son en-tête d'une ligne et ses cartes.
4. **Recettes** : la ligne d'une recette (titre, ce qu'elle fabrique, pastille d'état, action à droite),
   la recherche et les filtres.

Une donnée que la méthode ne publie pas garde « non publié », dans la forme de la maquette.

## Critères d'acceptation

- [x] Pour chacune des quatre pages, une capture de l'app posée à côté de la maquette montre les mêmes blocs,
  dans le même ordre, avec les mêmes formes de pastilles, de boutons et de lignes.
- [x] Aucune donnée n'est recopiée de la maquette : les chiffres et les textes viennent de la méthode.
- [x] Les tests de chaque page passent ; aucun n'est affaibli.
- [x] Captures avant / après jointes pour les quatre pages.

## Comment vérifier

- vue Projets : http://localhost:5273 → Projets
- vue Fiches : http://localhost:5273 → Fiches
- vue Sprints : http://localhost:5273 → Sprints
- vue Recettes : http://localhost:5273 → Recettes
- `pnpm --dir products/cop1/packages/web exec vitest run`
- preuves d'écran : `docs/pr-evidence/20261128124923448/` (cinq paires avant → après)

## Notes / décisions

- 2026-11-28 — Fiche née du retour du PO sur l'apparence, en cours de run.
- 2026-11-29 — Contrôle « prête » (ezk-pm) : GO après ajout du lien de la maquette. À construire en deux temps : Projets et Fiches, puis Sprints et Recettes. Le menu de ligne des fiches ne reçoit ici que son style ; son contenu appartient à la fiche des gestes.
- 2026-11-29 — Livrée. Deux développeurs en parallèle, une seule intégration. Comparaison à l'œil par le pilote : Sprints et Recettes suivent la maquette bloc pour bloc. Écarts gardés : les pastilles de priorité P0 et P1 sont colorées dans l'app, grises dans la maquette ; le bouton « + Ajouter » d'une recette appartient à une autre fiche. Le bouton « Groomer » de la liste reçoit sa commande dans la fiche des gestes.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ web : typecheck 0 + 610 tests (après fusion du main) |
| Revue adverse | ✅ ezk-reviewer GO |
| Before / after (UI) | ✅ Projets [avant](../../docs/pr-evidence/20261128124923448/projets-before.jpg) → [après](../../docs/pr-evidence/20261128124923448/projets-after.jpg) · Fiches [avant](../../docs/pr-evidence/20261128124923448/fiches-before.jpg) → [après](../../docs/pr-evidence/20261128124923448/fiches-after.jpg) · Sprints [avant](../../docs/pr-evidence/20261128124923448/sprints-before.jpg) → [après](../../docs/pr-evidence/20261128124923448/sprints-after.jpg) · Un sprint [avant](../../docs/pr-evidence/20261128124923448/un-sprint-before.jpg) → [après](../../docs/pr-evidence/20261128124923448/un-sprint-after.jpg) · Recettes [avant](../../docs/pr-evidence/20261128124923448/recettes-before.jpg) → [après](../../docs/pr-evidence/20261128124923448/recettes-after.jpg) |
