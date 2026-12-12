---
id: "20261008192643426"
title: "Proposer la milestone d'une nouvelle fiche et sa place dans le plan"
type: feature
priority: P1
product: mega-city
status: idea
blocked:
pr:
evidence: none # commande/règle de méthode, sans écran
created: 2026-10-08
---

# 20261008192643426 — Proposer la milestone d'une nouvelle fiche et sa place dans le plan

## En clair

Quand une fiche naît, personne ne lui propose d'objectif. On la range à la main, ou elle reste sans
milestone et sans place dans le plan. Cette fiche ajoute une proposition motivée : « cette fiche
va avec la milestone X, après telle fiche du plan ». Le PO accepte ou refuse. La version, elle, se
pose toujours à la construction (ADR-0083) : on ne la propose plus.

## Contexte / Problème

- **Cas fondateur, 2026-10-08.** Quatre fiches ajoutées le même jour ; aucune n'a pu être placée sans
  tout inspecter à la main.
- **Le modèle a changé depuis.** L'[ADR-0083](../products/mega-city/docs/adr/0083-version-etiquette-milestone-unite-de-preparation.md)
  fait de la milestone l'unité de préparation, et de la version une étiquette posée à la
  construction. Proposer une version à l'ajout contredirait cette décision.
- **Le trou qui reste.** `groom-milestone` prépare les fiches d'une milestone connue. `plan-lot` et
  `plan-head` lisent l'ordre du plan. Rien ne propose la milestone d'une fiche qui n'en a pas, ni
  l'endroit où l'insérer dans `PLAN.md`.

## Proposition

Une proposition, jamais une bascule. Au moment d'`add` (et à la demande pendant `review`) :

1. lire les milestones ouvertes (`features/milestones/`) et leurs fiches ;
2. rapprocher la nouvelle fiche par ses étiquettes (`labels:`) et son produit ;
3. dire la milestone proposée, sa raison, et la fiche du plan après laquelle l'insérer ;
4. sans milestone proche : le dire, et proposer d'en ouvrir une.

Le script rassemble les faits ; l'agent rédige la raison (ADR-0001).

## Critères d'acceptation

- [ ] Pour une fiche sans milestone, la proposition nomme une milestone ouverte et sa raison.
- [ ] Elle nomme la fiche du plan après laquelle insérer la nouvelle, ou dit « en fin de plan ».
- [ ] Elle n'écrit rien : la fiche et `PLAN.md` ne changent qu'après l'accord du PO.
- [ ] Sans milestone proche, elle le dit au lieu d'en inventer une.

## Comment vérifier

À préciser au groom : la commande retenue, sur une fixture à deux milestones.

## Notes / décisions
- **Étend** la famille `version` (`version check` / `list` / `close`) et le slot version d'`add`.
  Ne réimplémente pas `version check` (contrôle) — il le **complète** (proposition).
- **Cas fondateur** : les 4 fiches ajoutées le 2026-10-08, que je n'ai pas pu placer
  automatiquement — dont [Mesurer le coût tokens…](done/20261008182705779_adaptateur-cout-tokens-observabilite.md).
- Source de l'état « livrée / en cours / à venir » : le train de versions de `PLAN.md`.
- Capturée en `idea` sur demande PO (2026-10-08), **P1**.
- Rapatriée le 2026-11-03 de la branche `claude/ezk-grooming-sessions-dd9b52` (grooming du 2026-10-09, plan v0.11
  périmé) : repassée en idée, à regroomer contre le code d'aujourd'hui.
- **Mise en attente le 2026-11-03** (run autonome) : la fiche contredit
  [l'ADR-0083](../products/mega-city/docs/adr/0083-version-etiquette-milestone-unite-de-preparation.md).
  Elle propose une version dès l'ajout ou le groom d'une fiche. L'ADR, ta décision du 2026-10-23, dit
  que la version se pose à la construction, et que la poser trop tôt a coincé des versions prêtes. Deux
  issues : clore la fiche, ou la changer en « proposer la milestone d'une fiche », le trou d'outillage
  que l'ADR-0083 nomme. Ces deux exigences se contredisent : le choix te revient.
- 2026-12-12 — Décision PO : la version se pose quand on veut, plus de proposeur de version. La fiche devient « proposer la milestone et la place dans le plan », l'issue que la note du 2026-11-03 laissait au PO. Drapeau `deferred` retiré. Corps réécrit ; l'ancien reste dans git.
