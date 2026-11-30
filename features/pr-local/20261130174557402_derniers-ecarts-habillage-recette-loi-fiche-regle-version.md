> 🗎 Rendu de la fiche [features/20261130174557402_derniers-ecarts-habillage-recette-loi-fiche-regle-version.md](../done/20261130174557402_derniers-ecarts-habillage-recette-loi-fiche-regle-version.md)

# 20261130174557402 — Derniers écarts d'habillage : chemin d'une recette, paquets de la Loi, cases cochées, ouverture d'une règle, en-tête d'une version

**En clair.** Le dernier tour des pages laisse six petits écarts de forme avec la maquette. Aucun ne demande une donnée nouvelle : tout est déjà publié. On les corrige ensemble, page par page.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Un compte posé à côté d'une liste vient de la
même source que la liste. La maquette du PO est la référence d'écran : mêmes blocs, même ordre, mêmes formes.

## Contexte / Problème

Relevé du contrôle du 30 novembre, après les finitions du sprint précédent :

- **Page d'une recette** : « Source » et « Où elle est implémentée » écrivent le chemin complet du dossier de
  travail de l'instance. La maquette écrit un chemin court, relatif au projet (`tools/launcher`).
- **Page d'une recette, « Le concept »** : le schéma en caractères du fichier s'affiche, mais un caractère de
  coupure apparaît dans un cadre. À vérifier à l'œil.
- **Loi, onglet des paquets** : la liste suit l'ordre alphabétique. La maquette met d'abord les paquets
  installés dans le projet.
- **Page d'une fiche** : les critères cochés sont bleus. La maquette les coche en vert.
- **Page d'une règle** : le texte est découpé en sections titrées, sauf son ouverture, qui n'a pas de titre.
- **Page d'une version** : l'en-tête écrit ses comptes en lignes de texte. La maquette pose un grand nombre.

## Proposition

1. **Chemin d'une recette** : un chemin situé dans le dossier du projet s'écrit relatif à ce dossier. Le chemin
   complet reste au survol. Un chemin hors du projet reste entier. Aucun chemin n'est inventé.
2. **Schéma d'une recette** : le schéma s'affiche en police à chasse fixe, sans caractère de coupure, et défile
   en largeur s'il dépasse. S'il est déjà correct à l'écran, le dire et ne rien changer.
3. **Paquets de la Loi** : les paquets installés d'abord, puis les autres ; ordre alphabétique dans chaque groupe.
   Les comptes et les filtres ne changent pas.
4. **Cases cochées** : un critère coché reprend le vert de la maquette (jeton de couleur existant, pas une
   couleur nouvelle).
5. **Ouverture d'une règle** : l'ouverture reçoit le titre que lui donne la maquette. Si la maquette n'en donne
   pas, elle reste sans titre et la fiche le note.
6. **En-tête d'une version** : le compte des fiches livrées s'affiche en grand, comme dans la maquette, avec la
   même source que la liste de la page.

## Critères d'acceptation

- [x] La page d'une recette implémentée dans le projet écrit un chemin relatif au projet, chemin complet au
  survol ; un test couvre un chemin dans le projet et un chemin hors du projet.
- [x] Le schéma « Le concept » d'une recette s'affiche sans caractère de coupure, en chasse fixe.
- [x] L'onglet des paquets de la Loi liste les paquets installés d'abord ; un test vérifie l'ordre ; les comptes
  sont inchangés.
- [x] Un critère coché d'une fiche est vert, de la couleur de la maquette.
- [x] L'ouverture d'une règle est titrée comme dans la maquette, ou la fiche note que la maquette n'a pas de titre.
- [x] L'en-tête d'une version pose le compte des livrées en grand ; ce compte est celui de la liste de la page.
- [x] Capture avant / après jointe pour chaque page touchée, posée à côté de la maquette.

## Comment vérifier

- l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Recettes → une recette ajoutée ; Loi → paquets ; Fiches → une fiche livrée ; Loi → une règle ; Versions → une version
- `pnpm --dir products/cop1/packages/web exec vitest run`
- Preuves d'écran : recette [avant](../../docs/pr-evidence/20261130174557402/recette-avant.png) / [après](../../docs/pr-evidence/20261130174557402/recette-apres.png) · paquets de la Loi [avant](../../docs/pr-evidence/20261130174557402/paquets-avant.png) / [après](../../docs/pr-evidence/20261130174557402/paquets-apres.png) · critères d'une fiche [avant](../../docs/pr-evidence/20261130174557402/fiche-avant.png) / [après](../../docs/pr-evidence/20261130174557402/fiche-apres.png) · règle [avant](../../docs/pr-evidence/20261130174557402/regle-avant.png) / [après](../../docs/pr-evidence/20261130174557402/regle-apres.png) · version [avant](../../docs/pr-evidence/20261130174557402/version-avant.png) / [après](../../docs/pr-evidence/20261130174557402/version-apres.png)

## Notes / décisions

- 2026-11-30 — Fiche née du dernier tour des 29 pages. Écran seul, aucune donnée nouvelle. Restent hors fiche,
  faute de donnée publiée : le verdict des anciennes revues, le nom des objectifs, l'étape du process d'une règle.
2026-11-30 — Livrée, cinq corrections et un constat. Chemin d'une recette : écrit relatif au dossier du projet (racine publiée par la config du projet), chemin complet au survol ; un chemin hors du projet reste entier. Schéma « Le concept » : déjà conforme, aucun caractère de coupure dans la page, chasse fixe et défilement en largeur ; rien changé. Paquets de la Loi : rangés par état (installé par la loi, lu au démarrage, en partie en vigueur, disponible), alphabétique dans chaque état ; comptes et filtres inchangés. Critères cochés : verts, avec le jeton de couleur existant ; l'ancienne règle bleue est supprimée. Ouverture d'une règle : la maquette titre le bloc sans repère « Ce qu'elle impose » ; ce titre se pose sur l'ouverture seulement, jamais sur un aparté plus bas qui porte son propre libellé (« Preuve mince. »). En-tête d'une version : le compte des livrées en grand, lu dans la même liste que la page. À confirmer par le PO : l'ordre des paquets par état, plus fin que « installés d'abord ».


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ typecheck 0, 72 fichiers, 1140 tests sur l'état fusionné avec main |
| Revue adverse | ✅ ezk-reviewer GO ; le titre « Ce qu'elle impose », relevé par la revue, ne se pose plus que sur l'ouverture d'une règle |
| Before / after (UI) | recette [avant](../../docs/pr-evidence/20261130174557402/recette-avant.png) / [après](../../docs/pr-evidence/20261130174557402/recette-apres.png) · paquets de la Loi [avant](../../docs/pr-evidence/20261130174557402/paquets-avant.png) / [après](../../docs/pr-evidence/20261130174557402/paquets-apres.png) · critères d'une fiche [avant](../../docs/pr-evidence/20261130174557402/fiche-avant.png) / [après](../../docs/pr-evidence/20261130174557402/fiche-apres.png) · règle [avant](../../docs/pr-evidence/20261130174557402/regle-avant.png) / [après](../../docs/pr-evidence/20261130174557402/regle-apres.png) · version [avant](../../docs/pr-evidence/20261130174557402/version-avant.png) / [après](../../docs/pr-evidence/20261130174557402/version-apres.png) |
