> 🗎 Rendu de la fiche [features/20261129175153442_sprint-montre-son-but.md](../done/20261129175153442_sprint-montre-son-but.md)

# 20261129175153442 — Un sprint montre son but ou ses fiches, pas son nom de fichier

**En clair.** Beaucoup de sprints s'affichent sous un nom de fichier coupé, comme
« recettes-et-la-cloche-d-alertes-suivent-la-maque ». Ce n'est pas un titre. Quand le but du sprint est publié,
on le montre ; sinon on montre ce que le sprint a livré, et on le dit.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Un sprint est un lot de fiches livré d'un bloc.
À sa clôture, la méthode écrit un compte rendu dans `docs/sprints/`. Le but du sprint est la phrase qui dit ce
que le lot devait apporter.

## Contexte / Problème

Relevé du contrôle final du 29 novembre, sur la liste Sprints et sur la page d'une session. Faits vérifiés :

- **La méthode publie déjà le but.** `ezk board show --json` rend `sprints[].but`. Le compte rendu le porte
  depuis le sprint 93 : il est écrit à la clôture (`ezk sprint report --objective`). 5 sprints sur 97 l'ont.
- **Les 92 autres ne l'ont jamais écrit.** Leur `but` vaut `null`. Leur seul nom est celui du fichier, coupé à
  48 caractères. Aucune commande ne permet de l'ajouter après coup.
- **L'écran prend le nom de fichier comme titre** quand le but manque (`SprintsView.tsx`, `sprintTitle`) :
  « Sprint 92 — recettes-et-la-cloche-d-alertes-suivent-la-maque ».
- **Les fiches livrées sont publiées avec leur titre** (`sprints[].livrees[].title`), pour tous les sprints.
- **Sur la page d'une session**, une carte de sprint dit « 2026-11-04 · 1 fiche », sans le titre de la fiche
  (`SessionsView.tsx`). La maquette montre le but et les titres des fiches.

Il n'y a donc pas de volet méthode à écrire : la donnée qui existe est publiée. Le défaut est dans l'écran,
qui présente un nom de fichier comme un but.

## Proposition

1. **Avec un but publié** : rien ne change. « Sprint 95 — Mission control prend l'habillage de la maquette… ».
2. **Sans but publié** : le titre est « Sprint 92 », suivi des titres de ses fiches livrées. Une fiche : son
   titre. Plusieurs : le premier titre, puis « et 2 autres ». La ligne dit « but non publié » dans une
   infobulle, avec le nom du compte rendu.
3. **Un sprint sans but ni fiche livrée** garde son nom de fichier, écrit comme un nom de fichier : en
   caractères de code, pas comme un titre.
4. **Sur la page d'une session**, chaque carte de sprint montre les titres de ses fiches : deux au plus, puis
   « et N autres ». Le compte « N fiches » reste, tiré de la même liste.
5. Une seule fonction donne le titre d'un sprint. La liste Sprints, la page d'un sprint, la page d'une
   session, la page d'une rétro, le fil d'Ariane et la fenêtre « Lancer une rétro » l'emploient toutes.

## Critères d'acceptation

- [x] Un sprint avec un but publié affiche « Sprint N — but ». Un test le vérifie.
- [x] Un sprint sans but affiche « Sprint N » et le titre de sa première fiche livrée, avec « et N autres » au
  besoin. Aucun nom de fichier coupé ne sert de titre. Un test le vérifie.
- [x] L'infobulle d'un sprint sans but dit « but non publié » et nomme le compte rendu.
- [x] Sur la page d'une session, une carte de sprint montre les titres de ses fiches ; le compte affiché
  égale la longueur de la liste publiée.
- [x] La recherche de la liste Sprints trouve un sprint par le titre d'une de ses fiches, et toujours par son
  nom de fichier.
- [x] Capture avant / après jointe de la liste Sprints, sur les sprints 87 à 92.

## Comment vérifier

- vue Sprints : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Sprints → « Afficher plus » jusqu'au sprint 92, puis Sessions → une session du 4 novembre
- `ezk board show --json` : `sprints[].but` et `sprints[].livrees`
- `pnpm --dir products/cop1/packages/web exec vitest run`
- Preuves d'écran : liste Sprints [avant](../../docs/pr-evidence/20261129175153442/sprints-avant.png) / [après](../../docs/pr-evidence/20261129175153442/sprints-apres.png) · [page d'une session, après](../../docs/pr-evidence/20261129175153442/session-apres.png)

## Notes / décisions

- 2026-11-29 — Fiche née du contrôle final des 18 pages.
- 2026-11-29 — Le tri demandait un volet méthode, « publier le but du sprint ». La vérification montre qu'il
  est déjà livré, depuis le sprint 93. La fiche est donc d'écran seul. Écrire un but dans les 92 anciens
  comptes rendus serait réécrire des archives : non demandé.
- 2026-11-29 — Incertitude : le titre publié d'une fiche livrée porte sa référence d'intégration à la fin,
  par exemple « … (local 0010afbe) ». L'écran l'affichera tel quel. Séparer le titre et la référence est un
  volet méthode léger (`board show` publie deux champs), qui servirait aussi la mention « intégrée en local »
  de la maquette. Au pilote de dire s'il l'ajoute à cette story ou s'il en fait une fiche.
- 2026-11-29 — Hors de cette fiche, réservé au PO : les deux numérotations de sprints visibles dans les
  titres de sessions et de rétros.
- 2026-11-29 — [ezk-pm] DoR : PRÊTE. Décision : écran seul, la référence « (local 0010afbe) » s'affiche telle quelle ; l'écran ne la découpe pas à la regex (il n'invente pas de champ). À CONFIRMER PAR LE PO. Suite : le pilote crée une fiche sœur d'idée « `board show` sépare le titre d'une fiche livrée de sa référence d'intégration » (hors sprint 35) ; l'écran la lira quand elle sera livrée.
- 2026-11-29 — [ezk-pm] La fonction `sprintTitle` garde sa signature (`SprintSummary` vers texte) : la fenêtre « Lancer une rétro » et la page Rétros l'importent déjà. Vague 4, après la fiche des liens entre pages d'activité (mêmes fichiers).
2026-11-29 — Livrée. Sur l'instance du pilote : 99 sprints, 7 publient un but, 92 n'en publient pas et affichent le titre de leur première fiche livrée puis « et N autres » ; 2 n'ont ni but ni fiche et gardent leur nom de fichier, en caractères de code. À CONFIRMER PAR LE PO : afficher le titre d'une fiche à la place du but n'invente aucune donnée, mais seule l'infobulle dit « but non publié » ; dans le fil d'Ariane, la fenêtre « Lancer une rétro » et la carte Projets, il ne reste que « Sprint N — ». Limite notée par la revue : un sprint sans numéro, sans but et avec des fiches afficherait un titre de fiche sans le mot « Sprint » (aucun cas aujourd'hui). Pas de vraie capture « avant » de la page d'une session : celle prise montrait une session sans sprint ; le critère de capture porte sur la liste Sprints.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran : typecheck 0, tests verts après fusion de main (voir le journal du sprint) |
| Revue adverse | ✅ ezk-reviewer GO (128 tests ciblés ; la distinction but / titre de fiche tient par l'infobulle : à confirmer par le PO) |
| Before / after (UI) | [liste Sprints, avant](../../docs/pr-evidence/20261129175153442/sprints-avant.png) · [après](../../docs/pr-evidence/20261129175153442/sprints-apres.png) · [page d'une session, après](../../docs/pr-evidence/20261129175153442/session-apres.png) |
