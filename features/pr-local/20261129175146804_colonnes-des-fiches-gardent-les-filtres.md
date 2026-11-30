> 🗎 Rendu de la fiche [features/20261129175146804_colonnes-des-fiches-gardent-les-filtres.md](../done/20261129175146804_colonnes-des-fiches-gardent-les-filtres.md)

# 20261129175146804 — La vue Colonnes des Fiches garde la recherche, les filtres et le titre de la Liste

**En clair.** La page Fiches a deux vues : Liste et Colonnes. Passer en Colonnes change tout : la recherche et
les filtres disparaissent, le titre change, les colonnes ne sont pas les étapes du process. On fait des
Colonnes une autre forme de la même page, avec les mêmes filtres.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. La maquette du PO est la référence d'écran :
mêmes blocs, même ordre, mêmes formes. Une fiche avance par cinq étapes : idée, prête, en sprint, en revue,
livrée.

## Contexte / Problème

Relevé du contrôle final du 29 novembre, vérifié dans le code :

- **Deux composants sans lien.** La Liste vit dans `FichesView.tsx` et range les fiches par étape
  (`fichesListModel.ts`, `buildRows`). Les Colonnes vivent dans `FichesKanban.tsx`, un composant plus ancien.
  Il a ses propres réglages « Lot / Afficher / Trier », son titre « Fiches — vectorz », et quatre colonnes par
  statut : Idées, Prêtes, En cours, Livrées.
- **Les filtres ne suivent pas.** Un filtre posé en Liste est perdu en Colonnes, et l'inverse.
- **Le fil d'Ariane, lui, est bien là** dans les deux vues (« Projets › vectorz › Fiches », posé par
  `Board.tsx`). Le rapport le disait absent : la copie du texte de la page prouve le contraire.
- **L'étape « en revue » est publiée.** `ezk board process --json` rend cinq étapes, dont `en-revue`. Quand
  GitHub est coupé, comme sur vectorz, l'étape est vide et la méthode le signale (`reviewIndetermine: true`).
  La page Process dit alors « étape en revue inconnue ».

## Proposition

1. **Une page, deux formes.** La barre de recherche, les cinq filtres, les puces et le compte de résultats
   restent en haut dans les deux vues. La bascule Liste / Colonnes ne change que la forme du bas. Un filtre posé
   dans une vue reste posé dans l'autre.
2. **Même titre** : « Fiches », dans les deux vues. Le fil d'Ariane ne change pas.
3. **Cinq colonnes, celles du process** : idée, prête, en sprint, en revue, livrée. Elles lisent les mêmes
   lignes que la Liste. Quand la méthode dit l'étape « en revue » inconnue, la colonne le dit en mots :
   « inconnue : GitHub est coupé ». Elle n'affiche pas zéro.
4. Les réglages « Lot », « Afficher » et « Trier » de l'ancienne vue disparaissent : les filtres Version et
   Étape les remplacent. Les parkées suivent la puce « parkée : masquée », comme en Liste.
5. Les menus de filtre qui se ferment et le tri du menu Version sont dans la fiche sœur
   [Les menus de filtre des Fiches se ferment, et le menu Version se trie par version](../done/20261129191417470_menus-de-filtre-se-ferment-version-triee.md).

## Critères d'acceptation

- [x] En Colonnes, la recherche et les cinq filtres sont visibles et filtrent les colonnes. Un test pose un
  filtre en Liste, bascule, et retrouve le même filtre et le même compte.
- [x] Le titre est « Fiches » dans les deux vues ; le fil d'Ariane est identique. Un test le vérifie.
- [x] Les Colonnes montrent cinq colonnes dans l'ordre du process ; le total des colonnes égale le compte de
  résultats.
- [x] Avec une étape « en revue » inconnue, la colonne affiche la phrase et aucun chiffre. Un test le vérifie.
- [x] La colonne « livrée » n'affiche qu'un début, avec « Afficher plus (N sur M) » ; le total des colonnes reste égal
  au compte de résultats.
- [x] Capture avant / après jointe de la vue Colonnes.

## Comment vérifier

- vue Fiches : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Fiches → icône « Colonnes »
- `ezk board process --json` donne les cinq étapes et `reviewIndetermine`
- `pnpm --dir products/cop1/packages/web exec vitest run`
- Preuves d'écran : Colonnes [avant](../../docs/pr-evidence/20261129175146804/colonnes-avant.png) / [après](../../docs/pr-evidence/20261129175146804/colonnes-apres.png) · [après, filtre P1 posé](../../docs/pr-evidence/20261129175146804/colonnes-filtre-p1.png) · [retour en Liste, même filtre](../../docs/pr-evidence/20261129175146804/liste-meme-filtre.png)

## Notes / décisions

- 2026-11-29 — Fiche née du contrôle final des 18 pages.
- 2026-11-29 — Coupée par le pilote après le contrôle « prête » (ezk-pm) : les menus de filtre et le tri du
  menu Version sont partis dans la fiche sœur. Celle-ci garde la refonte des Colonnes, six critères.
- 2026-11-29 — La maquette ne dessine pas le contenu des Colonnes : son fichier statique n'a que l'intitulé
  « Vue par étape (5 colonnes) ». La forme d'une carte de colonne reste celle d'aujourd'hui.
- 2026-11-29 — Charge à surveiller : 526 fiches sont affichées d'un coup, dont 474 livrées. La colonne
  « livrée » a besoin d'un « Afficher plus » avec son compte, comme les autres listes longues.
- 2026-11-29 — Rappel : dans une carte déjà cliquable, le titre reste du texte. La règle est livrée, voir
  [Dans une ligne ou une tuile cliquable, le titre n'est plus un lien en plus](../done/20261129160038195_ligne-cliquable-sans-texte-lien.md).
- 2026-11-29 — [ezk-pm] DoR : PAS PRÊTE tant qu'elle n'est pas coupée (8 critères après ajout de celui de la colonne « livrée »). Coupe : le pilote crée une sœur « Les menus de filtre se ferment et la version se trie » (points 5 et 6, critères 5 et 6), à tirer seule, et retire ces deux points de la présente fiche, qui garde la refonte des Colonnes (6 critères).
- 2026-11-29 — [ezk-pm] Décision, étape « en revue » : une cinquième colonne, toujours présente (la maquette en a cinq). Quand la méthode publie `reviewIndetermine: true`, elle écrit « inconnue : GitHub est coupé » et aucun chiffre ; sinon elle montre ses fiches. Raison : zéro serait faux, l'absence cacherait l'étape. À CONFIRMER PAR LE PO.
- 2026-11-29 — [ezk-pm] Critère ajouté : la colonne « livrée » (474 fiches) est bornée avec « Afficher plus (N sur M) ». Rappel : dans une carte de colonne, le titre reste du texte (carte déjà cliquable).
2026-11-30 — Livrée. Sur l'instance du pilote : 50 idées, 1 prête, 3 en sprint, 489 livrées, soit 543 résultats ; « En revue » dit « inconnue : GitHub est coupé », sans chiffre. L'ancienne vue `FichesKanban` est supprimée avec ses réglages « Lot », « Afficher » et « Trier » : les filtres Version et Étape les remplacent. Décisions du développeur : aucun geste (Groomer, menu « ⋯ ») sur une carte de colonne, ils restent en Liste ; chaque colonne montre 20 fiches puis « Afficher plus (N sur M) ». Noté par la revue : une ligne ou une carte cliquable n'annonce pas un rôle de bouton aux lecteurs d'écran, comme partout dans l'écran depuis le sprint 31.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran : typecheck 0, 1058 tests (branche rebasée sur main) |
| Revue adverse | ✅ ezk-reviewer GO (le total des colonnes égale le compte de résultats dans tous les cas attaqués) |
| Before / after (UI) | [Colonnes, avant](../../docs/pr-evidence/20261129175146804/colonnes-avant.png) · [après](../../docs/pr-evidence/20261129175146804/colonnes-apres.png) · [après, filtre P1](../../docs/pr-evidence/20261129175146804/colonnes-filtre-p1.png) · [Liste, même filtre](../../docs/pr-evidence/20261129175146804/liste-meme-filtre.png) |
