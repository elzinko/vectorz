> 🗎 Rendu de la fiche [features/20261130174556192_process-cases-par-statut-ouvrent-les-fiches.md](../done/20261130174556192_process-cases-par-statut-ouvrent-les-fiches.md)

# 20261130174556192 — Process : les cases « Mes fiches par statut » ouvrent les Fiches, et la case idée dit ses bloquées

**En clair.** Sur la page Process, cinq cases comptent les fiches par statut. Dans la maquette, chaque case ouvre la page Fiches sur ce statut, et la case « idée » ajoute « · N bloquées ». Dans l'app, un clic ne fait rien et les bloquées manquent. On ajoute les deux, sans toucher au schéma du process.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Un compte posé à côté d'une liste vient de la
même source que la liste. La maquette du PO est la référence d'écran : mêmes blocs, même ordre, mêmes formes.

## Contexte / Problème

Relevé du contrôle du 30 novembre : c'est le dernier écart d'écran de la page Process. Le PO a demandé de garder
le schéma « Process de la méthode » tel qu'il est. Les cases sont au-dessus du schéma, dans le même fichier de
page (`ProcessView.tsx`), mais ne font pas partie du schéma (`ProcessMap.tsx` et ses fichiers de calcul).

- Un clic sur « à groomer » ou « sur main » reste sans effet.
- La case « idée » ne dit pas combien de ses fiches sont bloquées. La Vue d'ensemble, elle, le sait.

## Proposition

1. Chaque case est une tuile cliquable, une seule cible : elle ouvre la page Fiches filtrée sur son étape. Au
   clavier, Tab l'atteint, Entrée ou Espace l'ouvre. Son nom accessible dit ce qu'elle ouvre.
2. Le compte d'une case et le compte de la page ouverte disent la même chose. Si la page Fiches ne peut pas
   montrer toutes les fiches d'une étape (fenêtre des livrées, parkées masquées), la case le dit en clair,
   ou le lien ouvre la page dans l'état qui montre ce compte.
3. La case « idée » ajoute « · N bloquées » à sa légende, lu à la même source que la liste des Fiches
   (drapeau « bloquée »). Zéro bloquée : rien n'est ajouté. Donnée inconnue : rien n'est inventé.
4. Une case dont le compte est inconnu (« — ») ne s'ouvre pas.
5. Le schéma du process ne change pas : aucun des fichiers `ProcessMap.tsx`, `ProcessSections.tsx`,
   `processLayout.ts`, `processCrossings.ts`, `semanticZoom.ts` n'est modifié.

## Critères d'acceptation

- [x] Un clic sur chacune des cinq cases ouvre la page Fiches filtrée sur l'étape de la case ; un test le vérifie
  pour chaque étape.
- [x] Le nombre de résultats de la page ouverte est égal au compte de la case, sur les données réelles du projet
  vectorz ; sinon la case dit l'écart en clair. Un test porte sur l'égalité.
- [x] La case « idée » affiche « · N bloquées », avec N égal au nombre de fiches à l'étape idée qui portent le
  drapeau « bloquée » dans la liste des Fiches ; elle n'affiche rien pour zéro.
- [x] Une case au compte inconnu n'est ni cliquable ni atteignable au clavier.
- [x] Chaque case a une seule cible et un nom accessible « Ouvrir … » ; aucun lien posé à l'intérieur.
- [x] `git diff` ne montre aucun changement dans les cinq fichiers du schéma ; une capture du schéma avant et
  après est identique.
- [x] Capture avant / après de la page Process jointe.

## Comment vérifier

- l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Process → cliquer chaque case
- `pnpm --dir products/cop1/packages/web exec vitest run`
- `git diff main -- products/cop1/packages/web/src/board/ProcessMap.tsx products/cop1/packages/web/src/board/ProcessSections.tsx products/cop1/packages/web/src/board/processLayout.ts products/cop1/packages/web/src/board/processCrossings.ts products/cop1/packages/web/src/board/semanticZoom.ts` (vide)
- Preuves d'écran : page Process [avant](../../docs/pr-evidence/20261130174556192/process-avant.png) / [après](../../docs/pr-evidence/20261130174556192/process-apres.png) · schéma [avant](../../docs/pr-evidence/20261130174556192/schema-avant.png) / [après](../../docs/pr-evidence/20261130174556192/schema-apres.png) (même empreinte) · [Fiches ouvertes depuis la case idée](../../docs/pr-evidence/20261130174556192/fiches-ouverte-idee.png)

## Notes / décisions

- 2026-11-30 — Fiche née du dernier tour des 29 pages. Le pilote avait gardé ces cases hors du run par prudence :
  elles vivent dans le fichier de la page Process. La consigne du PO porte sur le schéma ; les cases n'en font pas
  partie. À confirmer par le PO : toucher `ProcessView.tsx` hors du schéma.
2026-11-30 — Livrée. Chaque case ouvre la page Fiches sur son étape, au clic et au clavier. Le compte d'une case se calcule maintenant comme celui de la page ouverte (mêmes lignes, même filtre, parkées masquées) : les deux disent toujours la même chose, même quand le total publié par le process diffère. Sur vectorz : 50 idées dont 17 bloquées, 1 prête, 1 en sprint, 495 livrées ; « en revue » reste inconnue car GitHub est coupé, la case dit « — » et ne s'ouvre pas. Trouvé par la revue : une recherche restée dans la barre du haut filtrait la page ouverte sans que la case le sache ; tout lien qui ouvre les Fiches vide désormais cette recherche (cela vaut aussi pour les liens des Objectifs, des Versions et de la DoR). Le schéma n'a pas bougé : aucun diff sur ses cinq fichiers, les deux captures ont la même empreinte.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ typecheck 0, 72 fichiers, 1129 tests |
| Revue adverse | ✅ ezk-reviewer GO ; la recherche restée dans la barre du haut, relevée par la revue, est vidée à l'ouverture par un lien |
| Before / after (UI) | [avant](../../docs/pr-evidence/20261130174556192/process-avant.png) / [après](../../docs/pr-evidence/20261130174556192/process-apres.png) · schéma inchangé : [avant](../../docs/pr-evidence/20261130174556192/schema-avant.png) / [après](../../docs/pr-evidence/20261130174556192/schema-apres.png) · [Fiches ouvertes depuis la case idée](../../docs/pr-evidence/20261130174556192/fiches-ouverte-idee.png) |
