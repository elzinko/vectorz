---
id: "20261129175146804"
title: "La vue Colonnes des Fiches garde la recherche, les filtres et le titre de la Liste"
type: feature
priority: P2
product: cop1
milestone: board
version:
labels: [theme:mission-control, fiches]
status: idea
blocked:
depends: []
pr:
evidence: before-after
created: 2026-11-29
---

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
- **Les menus de filtre restent ouverts.** `FilterMenu` ne se ferme ni après un choix, ni au clic ailleurs. Deux
  menus ouverts se chevauchent.
- **Le menu Version est trié comme du texte** : v0.19.0, v0.2.0, v0.20.0 (`filterOptions`, tri alphabétique).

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
5. **Un menu de filtre se ferme** après un choix, au clic ailleurs et à la touche Échap. Un seul menu est
   ouvert à la fois.
6. **Le menu Version va de la plus récente à la plus ancienne**, en ordre de version ; « sans version » à la
   fin. La fonction de comparaison existe déjà (`svCmp`, `helpers.ts`).

## Critères d'acceptation

- [ ] En Colonnes, la recherche et les cinq filtres sont visibles et filtrent les colonnes. Un test pose un
  filtre en Liste, bascule, et retrouve le même filtre et le même compte.
- [ ] Le titre est « Fiches » dans les deux vues ; le fil d'Ariane est identique. Un test le vérifie.
- [ ] Les Colonnes montrent cinq colonnes dans l'ordre du process ; le total des colonnes égale le compte de
  résultats.
- [ ] Avec une étape « en revue » inconnue, la colonne affiche la phrase et aucun chiffre. Un test le vérifie.
- [ ] Un menu de filtre se ferme après un choix, au clic ailleurs et à Échap ; ouvrir un second menu ferme
  le premier.
- [ ] Le menu Version liste v0.23.0 avant v0.9.0, et v0.9.0 avant v0.2.0. Un test le vérifie.
- [ ] Capture avant / après jointe de la vue Colonnes.

## Comment vérifier

- vue Fiches : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Fiches → icône « Colonnes »
- `ezk board process --json` donne les cinq étapes et `reviewIndetermine`
- `pnpm --dir products/cop1/packages/web exec vitest run`

## Notes / décisions

- 2026-11-29 — Fiche née du contrôle final des 18 pages.
- 2026-11-29 — Si la story déborde, livrer d'abord les points 5 et 6 (menus), qui tiennent seuls, puis la
  refonte des Colonnes.
- 2026-11-29 — La maquette ne dessine pas le contenu des Colonnes : son fichier statique n'a que l'intitulé
  « Vue par étape (5 colonnes) ». La forme d'une carte de colonne reste celle d'aujourd'hui.
- 2026-11-29 — Charge à surveiller : 526 fiches sont affichées d'un coup, dont 474 livrées. La colonne
  « livrée » a besoin d'un « Afficher plus » avec son compte, comme les autres listes longues.
- 2026-11-29 — Rappel : dans une carte déjà cliquable, le titre reste du texte. La règle est livrée, voir
  [Dans une ligne ou une tuile cliquable, le titre n'est plus un lien en plus](done/20261129160038195_ligne-cliquable-sans-texte-lien.md).
