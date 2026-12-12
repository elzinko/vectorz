---
milestone: promesses-mesurees
nom: "Les promesses de la méthode se mesurent"
created: 2026-12-12
---

# Objectif « promesses-mesurees » — Les promesses de la méthode se mesurent

**En clair.** Une rétro promet souvent : « ce problème ne reviendra pas ». Personne ne vérifie
ensuite. Cet objectif réunit les fiches qui font vérifier ces promesses par un outil de la méthode,
et qui montrent les verdicts dans mission control. Le PO ne juge plus que ce qui ne se mesure pas.

Créé le 2026-12-12, après la ratification de
l'[ADR-091](../../docs/adr/ADR-091-les-promesses-de-la-methode-se-mesurent.md) par le PO. Le PO a
ajouté le même jour une exigence : voir les métriques en place dans mission control. La méthode lit
ce fichier (`loaders/milestones.ts`) et publie le nom par `ezk board show --json`.
