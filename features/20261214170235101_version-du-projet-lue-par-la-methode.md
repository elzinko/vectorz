---
id: "20261214170235101"
title: "Mission control : la version du projet vient toujours de la méthode, lue dans git par un script"
type: bug
priority: P2
product: cop1
milestone: board
version:
labels: [theme:mission-control, versions, origine:revue-sprint-117]
status: idea
evidence: auto
created: 2026-12-14
---

# 20261214170235101 — Mission control : la version du projet vient toujours de la méthode, lue dans git par un script

**En clair.** Le sélecteur de projet affiche la dernière version étiquetée. Quand la méthode ne
publie pas sa page Versions, mission control calcule ce numéro lui-même, à partir d'une autre
liste. Il ne devrait jamais calculer : la méthode doit toujours publier ce numéro, lu dans les
étiquettes git par un script, et mission control doit seulement l'afficher.

**Si tu arrives frais.** Mission control est l'écran web de la méthode (`products/cop1`). La règle
ADR-086 dit qu'il ne calcule aucune donnée : il relaie ce que publie `ezk … --json`. Une
**étiquette** est le tag git `vX.Y.Z` posé quand on coupe une version.

## Contexte / Problème

Relevé par la revue du sprint 117, comme constat non bloquant et antérieur à la story
(`features/reviews/20261213181623703-selecteur-derniere-version/REVIEW.md`, ligne 49).

Aujourd'hui, `latestTaggedVersion` (`products/cop1/packages/web/src/board/Chrome.tsx`) suit deux
chemins :

```
page Versions publiée ?  ── oui ──▶ derniereEtiquette publiée par la méthode   (juste)
                         └─ non ──▶ mission control cherche dans versions.past (calcul maison)
```

Le second chemin est un petit écart à ADR-086. Il peut aussi diverger du vrai dernier tag git.

Décision du PO (2026-12-14) : « on doit pourtant lire la version du code non ? il faut un script
reproductible ». La source de vérité est donc le dépôt lui-même (ses tags git), lue par un script
de la méthode, toujours le même.

## Proposition

1. La méthode publie **toujours** la dernière étiquette du projet, même sans page Versions :
   un script déterministe lit les tags git `vX.Y.Z` du dépôt et rend la plus récente, ou rien.
   Même dépôt, même sortie.
2. Ce champ part dans le contrat `--json` déjà consommé par mission control.
3. Mission control affiche ce champ tel quel. Le repli sur `versions.past` est supprimé.
4. Pas de tag : « pas encore de version », comme aujourd'hui.

## Critères d'acceptation

- [ ] Un script de la méthode rend la dernière étiquette `vX.Y.Z` d'un dépôt ; un test le joue sur un
      dépôt jetable avec 0, 1 et plusieurs tags (dont un tag non conforme, ignoré).
- [ ] Le contrat `--json` lu par mission control porte ce champ, même quand la page Versions n'est
      pas publiée.
- [ ] `latestTaggedVersion` ne lit plus `versions.past` : un test le prouve (page Versions absente,
      champ publié → le champ est affiché).
- [ ] Sur vectorz, samplerz et muti, le numéro affiché égale `git describe --tags --abbrev=0` du dépôt.

## Comment vérifier

- `ezk board show --json --root <projet>` : le champ de dernière étiquette est présent.
- `git -C <projet> describe --tags --abbrev=0` : même valeur.
- vue selecteur : http://localhost:5273 → bouton de projet en haut à gauche.
