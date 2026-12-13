---
id: "20261129215402741"
title: "Le coût de `avancement` ne croît plus avec le nombre de branches laissées par les sprints"
type: bug
priority: P2
product: mega-city
milestone: qualite
version:
labels: [theme:gate, performance]
status: idea
blocked:
depends: []
pr:
evidence: none # commande et gate, aucun écran
created: 2026-11-29
---

# 20261129215402741 — Le coût de `avancement` ne croît plus avec le nombre de branches laissées par les sprints

**En clair.** Une commande de la méthode examine chaque branche locale pas encore fusionnée. Un run de plusieurs
sprints laisse des dizaines de branches et de dossiers de travail. La commande ralentit alors jusqu'à faire
échouer un test de la gate, alors que rien n'est cassé.

**Si tu arrives frais.** La gate est le contrôle complet de la méthode avant une livraison. Un de ses tests
lance deux fois la commande `avancement`, avec un délai de 60 secondes. Un sprint construit chaque story dans
un dossier de travail à elle, sur une branche à elle, puis l'intègre par un seul commit. La branche de la story
reste donc « non fusionnée » aux yeux de git, même livrée.

## Contexte / Problème

Constat du 29 novembre, fin du sprint 35. La gate a échoué deux fois de suite sur le main, machine calme, sur
le seul test `project-root-bins.test.ts` : « sans argument ni variable ». Le dépôt portait 50 branches locales
et 28 dossiers de travail. `avancement` passe par `sessions-collect.ts`, qui lance un `git merge-tree` par
branche non fusionnée. Seule, la commande prenait 5,5 secondes. Après le retrait de 14 dossiers de stories déjà
livrées et de leurs branches, elle prend 3,1 secondes et la gate repasse au vert.

Le même test avait déjà dépassé son délai cinq fois dans la journée. On avait cru à la charge de la machine.

**Le cas revient le 13 décembre.** Une session de recette a joué la gate complète sur le main `04ad1d45`.
Aucune autre gate ni aucun test ne tournait. Le même test a échoué : délai de 60 secondes dépassé. Les 3 087
autres tests étaient verts. Rejoué seul, le fichier passe : 9 tests sur 9, en 9,7 secondes. Le dépôt portait
41 branches locales, dont 21 non fusionnées, et 18 dossiers de travail. Seule, `avancement --json` prenait
3,8 à 4 secondes. Le ménage du 29 novembre n'a donc tenu que deux semaines : les sprints suivants ont refait
le stock de branches.

## Proposition

1. Mesurer d'abord : le temps de `avancement --json` avec 5, 25 et 50 branches non fusionnées, sur un dépôt
   d'essai.
2. Réduire le coût : un seul appel git pour toutes les branches, ou ne regarder que les branches qui portent
   une fiche en cours. Le choix se fait sur la mesure.
3. Le test garde son délai. Il ne doit plus dépendre du nombre de branches du dépôt où la gate tourne : il
   tourne sur un dépôt d'essai, ou il borne ce qu'il examine.
4. `ezk-sprint` dit, à la clôture, combien de dossiers de travail et de branches de stories livrées restent,
   et donne la commande qui les retire.

## Critères d'acceptation

- [ ] Une mesure avant / après est notée dans la fiche, pour 5, 25 et 50 branches.
- [ ] Avec 50 branches non fusionnées, `avancement --json` reste sous 3 secondes sur le poste de mesure.
- [ ] Le test « sans argument ni variable » passe dans la gate avec 50 branches présentes ; un test le prouve
  sur un dépôt d'essai.
- [ ] La clôture d'un sprint nomme les dossiers et branches de stories livrées qui restent.
- [ ] La sortie de `avancement --json` ne change pas : un test compare avant et après sur la fixture.

## Comment vérifier

- `pnpm --dir products/mega-city gate`
- sur un dépôt d'essai portant 50 branches : `time ezk --root <dépôt> avancement --json`

## Notes / décisions

- 2026-11-29 — Fiche née de la clôture du sprint 35. Huit dossiers de travail d'agents restent verrouillés par
  l'outil de l'app : le pilote ne les a pas retirés de force.
- 2026-12-13 — Cas ajouté par la recette de la milestone `promesses-mesurees`, à la demande du PO. Le défaut
  revient deux semaines après un ménage : un ménage à la main ne suffit pas. La fiche mérite d'être groomée.
  Priorité inchangée.
