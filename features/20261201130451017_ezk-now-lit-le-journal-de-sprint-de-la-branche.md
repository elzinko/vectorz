---
id: "20261201130451017"
title: "ezk now dit « sprint ouvert : non » en plein sprint : il ne lit pas le journal de la branche"
type: bug
priority: P1
product: mega-city
milestone:
status: ready
pr:
created: 2026-12-01
---

# 20261201130451017 — ezk now ne voit pas le sprint ouvert

## En clair

Pendant un sprint, `ezk now` affiche « sprint ouvert : non » et propose d'en démarrer un autre. Le
tableau de bord lit la même réponse (`ezk now --json`), donc il se trompe aussi. La cause : le
journal de sprint a déménagé, et `ezk now` le cherche encore à l'ancienne adresse. On lui donne la
bonne.

## Contexte / Problème

- Depuis la fiche [Journal de sprint hors du worktree](done/20261004181110201_sprint-md-par-branche-hors-worktree.md),
  `sprint.sh` écrit le journal dans `<git-common-dir>/ezk/sprints/<branche>.md`.
- `ezk now` lit toujours `SPRINT.md` à la racine du projet (`src/io/now-state.ts`). Ce fichier
  n'existe plus : la liste des stories ouvertes est donc toujours vide.
- Constaté le 2026-12-01 sur muti, sprint 1 ouvert sur `integration/1.8.0`, deux stories non livrées :
  `ezk now` disait « sprint ouvert : non », et sa suite conseillait `/ezk-sprint run`.
- Le défaut touche tout projet, vectorz compris.

## Valeur

La boussole et le tableau de bord disent vrai sur le sprint en cours. Sans ça, une session autonome
peut ouvrir un second sprint par-dessus le premier.

## Proposition

- `now-state.ts` cherche le journal de la branche courante, avec la même règle de nommage que
  `sprint.sh` : le « / » d'une branche devient un sous-dossier, HEAD détaché se range sous `_detached`.
- S'il n'y a pas de journal, il retombe sur le `SPRINT.md` de la racine (anciens projets, dossier
  hors git).
- Un sprint clos (`Statut: clos` dans les cinq premières lignes, même test que `sprint.sh`) ne
  compte aucune story ouverte, même abandonné avec des cases vides.

## Critères d'acceptation

- [x] Avec un journal de branche ouvert et aucun `SPRINT.md` à la racine, `nowState` rend les ids des
      cases `- [ ]`.
- [x] Un journal `Statut: clos` rend une liste vide.
- [x] Le journal d'une autre branche n'est pas lu.
- [x] Sans journal, le `SPRINT.md` de la racine est encore lu ; avec les deux, le journal gagne.
- [x] Les tests existants de `ezk now` restent verts ; la vérification de types passe.

## Comment vérifier

```bash
pnpm --dir products/mega-city exec vitest run src/__tests__/now
```

Sur un projet dont un sprint est ouvert :

```bash
ezk --root <projet> now
```

La ligne « sprint ouvert » dit « oui », suivie des ids des stories ouvertes.

## Notes / décisions

- 2026-12-01, revue adverse `ezk-reviewer` : GO. Deux réserves traitées : le nom du journal se calcule
  octet par octet, comme le `sed` de `sprint.sh` (une branche accentuée trouvait un autre fichier) ; un
  test couvre un vrai worktree lié. Réserve laissée : pas de `realpath` sur le chemin, inutile en lecture.
- 2026-12-01, gate : deux tests à sous-processus ont dépassé leur délai de 60 s dans le worktree du
  correctif. Vérifié : `now-close.test.ts` y échoue aussi avec l'ancien `now-state.ts`, et passe en 55 s
  sur le checkout principal. C'est le worktree frais qui est lent, pas ce correctif.
- 2026-12-01 : trouvé pendant un run autonome sur muti. Le PO avait demandé que la méthode affiche des
  données justes au tableau de bord.
- Hors de cette fiche : `ezk board show --json` ne liste que les sprints **clos** (`sprints[]` vient de
  `docs/sprints/`). Un sprint ouvert n'y apparaît pas. À décider à part.
