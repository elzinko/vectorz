---
id: "20261214170235101"
title: "Mission control : la version du projet vient toujours de la méthode, lue dans git par un script"
type: bug
priority: P2
product: cop1
milestone: board
version:
labels: [theme:mission-control, versions, origine:revue-sprint-117]
status: ready
evidence: auto
created: 2026-12-14
---

# 20261214170235101 — Mission control : la version du projet vient toujours de la méthode, lue dans git par un script

**En clair.** Le sélecteur de projet affiche la dernière version étiquetée. La méthode publie déjà
ce numéro, lu dans les étiquettes git par une fonction fixe. Mais mission control ne le lit que si
toute la page Versions arrive intacte ; sinon il calcule un numéro lui-même, dans une autre liste.
On lui fait lire le seul numéro, et on supprime son calcul.

**Si tu arrives frais.** Mission control est l'écran web de la méthode (`products/cop1`). La règle
ADR-086 dit qu'il ne calcule aucune donnée : il relaie ce que publie `ezk … --json`. Une
**étiquette** est le tag git `vX.Y.Z` posé quand on coupe une version.

## Contexte / Problème

Relevé par la revue du sprint 117, comme constat non bloquant et antérieur à la story
(`features/reviews/20261213181623703-selecteur-derniere-version/REVIEW.md`, ligne 49).

Décision du PO (2026-12-14) : « on doit pourtant lire la version du code non ? il faut un script
reproductible ». La source de vérité est le dépôt lui-même, ses tags git.

**Constat du grooming (2026-12-14) : le script existe déjà.** `ezk board show --json` publie
`versions.prochaineCoupe.derniereEtiquette`. Il la calcule avec `derniereEtiquette`
(`products/mega-city/src/core/coupe.ts`) sur les tags du dépôt (`boardShowData`,
`products/mega-city/src/io/board-show.ts`). La fonction ne garde que les tags `vX.Y.Z` stricts et
prend le plus haut. Même dépôt, même sortie. Relevé le 2026-12-14 :

```
vectorz  → v0.23.0
samplerz → v0.9.5
muti     → v1.7.0   (git describe dirait « backup-pre-merge-train-… » : la méthode l'ignore, à juste titre)
```

Le défaut est donc côté mission control :

```
ezk board show --json
  └─ versions.prochaineCoupe.derniereEtiquette   (toujours publié)
        │
        ▼  readVersionsPage (ezkPlanTranslator.ts) : tout ou rien
     page Versions complète et bien formée ?
        ├─ oui ─▶ le numéro publié                         (juste)
        └─ non ─▶ latestTaggedVersion (Chrome.tsx) cherche dans versions.past (calcul maison)
```

Un seul lot ou un seul verdict mal formé fait perdre le numéro, et mission control en invente un.

## Valeur

Le PO lit dans l'en-tête le vrai dernier tag du dépôt, celui qu'il a posé. Jamais un numéro
déduit par l'écran. C'est la promesse d'ADR-086 : mission control ne ment pas par omission.

## Proposition

1. Le traducteur (`products/cop1/packages/app/src/features/board/ezkPlanTranslator.ts`) lit
   `versions.prochaineCoupe.derniereEtiquette` **à part**, sans dépendre du reste de la page
   Versions, et le passe au projet dans un champ dédié.
2. `latestTaggedVersion` (`products/cop1/packages/web/src/board/Chrome.tsx`) affiche ce champ :
   un numéro, ou « pas encore de version » si la méthode publie `null`.
3. Champ absent du contrat : « non publié ». Le repli sur `versions.past` est supprimé.
4. Côté méthode, rien ne change : on ajoute seulement un test qui fige le comportement de
   `derniereEtiquette` sur un dépôt réel.

## Critères d'acceptation

- [ ] Un test de la méthode joue `boardShowData` sur un dépôt git jetable : 0 tag → `null` ;
      `v0.1.0` + `v0.2.0` → `v0.2.0` ; un tag `backup-x` et un tag `v1.0.0-rc.1` sont ignorés.
- [ ] Le traducteur publie le numéro même quand la page Versions est mal formée ; un test le prouve.
- [ ] `latestTaggedVersion` ne lit plus `versions.past` ; un test couvre les trois cas : numéro,
      `null` (« pas encore de version »), champ absent (« non publié »).
- [ ] Sur vectorz, samplerz et muti, l'en-tête montre la même valeur que
      `ezk board show --json --root <projet>` (v0.23.0, v0.9.5, v1.7.0 au 2026-12-14).

## Dépendances

- Dépôt samplerz, `/Users/elzinko/git/samplerz` : accès constaté le 2026-12-14 (lecture des tags).
- Dépôt muti, `/Users/elzinko/git/bacasable/muti` : accès constaté le 2026-12-14 (lecture des tags).
- Aucune autre fiche ni service.

## Taille

4 critères, 2 surfaces (le traducteur du daemon et l'écran). Tient dans un sprint.

## Comment vérifier

- `ezk board show --json --root <projet>` : lire `versions.prochaineCoupe.derniereEtiquette`.
- `pnpm --dir products/cop1/packages/app test` puis `pnpm --dir products/cop1/packages/web test`.
- vue selecteur : http://localhost:5273 → bouton de projet en haut à gauche, pour chaque projet.
