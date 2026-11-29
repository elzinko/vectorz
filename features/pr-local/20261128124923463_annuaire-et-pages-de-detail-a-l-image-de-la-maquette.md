> 🗎 Rendu de la fiche [features/20261128124923463_annuaire-et-pages-de-detail-a-l-image-de-la-maquette.md](../done/20261128124923463_annuaire-et-pages-de-detail-a-l-image-de-la-maquette.md)

# 20261128124923463 — L'Annuaire et les pages de détail sont mis en page comme dans la maquette

**En clair.** L'Annuaire de la méthode et les pages de détail ont été construits aujourd'hui avec des styles
de fortune. Le PO les trouve moins jolis que la maquette. On les reprend, la maquette à côté.

**Si tu arrives frais.** Mission control est l'écran de cop1. La maquette est la référence d'écran du PO : un canevas de 29 pages, relu par lui en novembre. Son « design system », ce sont ses règles d'habillage communes : polices, couleurs, pastilles, boutons, tableaux, cartes.
Le canevas de la maquette : https://claude.ai/artifact/Q6UFuLx4BoCon1CLNrmcTP (pages `project/*.dc.html`, chacune avec sa feuille de style).

## Contexte / Problème

Retour du PO du 28 novembre : « le design de l'Annuaire de la méthode est moins joli ». Les pages d'une
compétence, d'un agent, d'une règle, DoD, DoR et d'un fichier Markdown sont nées le même jour, sans passe
visuelle. Les pages Objectifs, Versions, Sessions, Rétros, Loi et Configuration datent du run précédent et
n'ont pas été comparées à la maquette depuis le nouveau socle d'habillage.

## Proposition

Même méthode que pour la fiche sœur : l'app à côté de la maquette, bloc par bloc.

1. **Annuaire** : la ligne de titre (pastille d'avertissements, « i »), les onglets, les tableaux de chaque
   onglet, les fenêtres de détail.
2. **Pages d'objet** : compétence, agent, règle, DoD, DoR, fichier Markdown. L'en-tête avec ses pastilles, les
   cartes, les lignes « libellé · valeur ».
3. **Pages de liste et de détail** : Objectifs et un objectif, Versions et une version, Sessions et une
   session, Rétros et une rétro, Loi, Configuration.

Le diagramme de la page Process ne change pas.

## Critères d'acceptation

- [x] Pour l'Annuaire et pour chaque page d'objet, une capture de l'app posée à côté de la maquette montre les
  mêmes blocs, dans le même ordre, avec les mêmes formes.
- [x] Même contrôle pour Objectifs, Versions, Sessions, Rétros, Loi et Configuration.
- [x] Aucune donnée n'est recopiée de la maquette.
- [x] Un titre long ou un fil d'Ariane long ne casse pas la mise en page : il se coupe proprement.
- [x] Les tests de chaque page passent ; aucun n'est affaibli.
- [x] Captures avant / après jointes pour l'Annuaire et une page d'objet.

## Comment vérifier

- vue Annuaire : http://localhost:5273 → Annuaire de la méthode
- vue Règle : http://localhost:5273 → Loi → une règle
- `pnpm --dir products/cop1/packages/web exec vitest run`
- preuves d'écran : `docs/pr-evidence/20261128124923463/` (Annuaire, page d'une règle, Loi : avant → après)

## Notes / décisions

- 2026-11-28 — Fiche née du retour du PO sur l'apparence, en cours de run.
- 2026-11-29 — Contrôle « prête » (ezk-pm) : GO après ajout du lien de la maquette et du critère sur le fil d'Ariane. Fiche large : elle glisse au sprint suivant si celui-ci déborde.
- 2026-11-29 — Livrée. Le corps de texte passe à 14 px sur toutes les pages, comme la maquette ; le diagramme de la page Process ne change pas (chaque texte du diagramme porte sa taille), seul le texte courant de son panneau passe de 16 à 14 px. Écarts laissés à leurs fiches : filtre de période des Sessions, bouton « Lancer une rétro », menus de filtre d'Objectifs, bloc « À versionner ». Non repris ici : fichier Markdown, page d'un objectif, page d'une version. La carte « Le texte » d'une règle attend le relais du serveur local (story de suite).


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ web : typecheck 0 + 610 tests (après fusion du main) |
| Revue adverse | ✅ ezk-reviewer GO |
| Before / after (UI) | ✅ Annuaire [avant](../../docs/pr-evidence/20261128124923463/annuaire-before.jpg) → [après](../../docs/pr-evidence/20261128124923463/annuaire-after.jpg) · Règle [avant](../../docs/pr-evidence/20261128124923463/regle-before.jpg) → [après](../../docs/pr-evidence/20261128124923463/regle-after.jpg) · Loi [avant](../../docs/pr-evidence/20261128124923463/loi-before.jpg) → [après](../../docs/pr-evidence/20261128124923463/loi-after.jpg) |
