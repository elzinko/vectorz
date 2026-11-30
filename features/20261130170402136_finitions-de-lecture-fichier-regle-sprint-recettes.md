---
id: "20261130170402136"
title: "Finitions de lecture : listes d'un fichier sans doublon, gras bien rendu, page d'un sprint et liste des recettes"
type: feature
priority: P2
product: cop1
milestone: board
version:
labels: [theme:mission-control, finitions]
status: ready
blocked:
depends: []
pr:
evidence: before-after
created: 2026-11-30
---

# 20261130170402136 — Finitions de lecture : listes d'un fichier sans doublon, gras bien rendu, page d'un sprint et liste des recettes

**En clair.** Le dernier tour des pages a relevé cinq petits défauts de lecture. Le lecteur de fichiers signale des lignes de liste en double à la machine. Un gras reste en astérisques dans le texte d'une règle. La page d'un sprint dit « non cité » pour une rétro absente. La liste des recettes commence par les incomplètes. On les corrige ensemble.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Un compte posé à côté d'une liste vient de la
même source que la liste. La maquette du PO est la référence d'écran : mêmes blocs, même ordre, mêmes formes.

## Contexte / Problème

Relevé du contrôle du 30 novembre, sur l'état final du chantier :

- **Lecteur de fichiers** (« Afficher » sur une compétence) : la console signale trois fois « two children with the
  same key » dans le rendu d'une liste (`FileCard`, `markdownDocument`). Le navigateur peut alors doubler ou
  omettre une ligne de liste.
- **Texte d'une règle** : un gras reste en astérisques (« La **fiche features/… »), sur la règle
  « Human-Facing Artefact Lisibility ».
- **Page d'un sprint** : l'état de la rétro s'écrit « non cité » ; la maquette dit « pas encore de rétro ». La
  ligne « Précédente » affiche un titre de rétro sur cinq lignes.
- **Page d'une session** : l'en-tête dit « 1 parkée masquée », et la liste de la page montre cette fiche parkée.
  La fiche est masquée dans la liste des Fiches, pas ici : la phrase est ambiguë.
- **Liste des recettes** : les recettes « Incomplète » ouvrent la liste ; la maquette met d'abord les ajoutées et
  les prêtes.

## Proposition

1. **Listes d'un fichier** : chaque élément rendu a une clé unique. Un test rend un fichier avec plusieurs
   listes et listes imbriquées, et vérifie qu'aucun avertissement de clé ne sort.
2. **Gras** : trouver pourquoi ce gras n'est pas rendu (gras qui contient du code ou un chemin, gras coupé par
   un retour à la ligne) et le corriger dans le rendu en ligne, sans exécuter de HTML.
3. **Sprint** : l'état dit « pas encore de rétro » quand aucune rétro ne relit le sprint. « Précédente » tient sur
   deux lignes, le titre complet au survol.
4. **Session** : la phrase dit où la fiche est masquée : « 1 parkée, masquée dans la liste des Fiches ».
5. **Recettes** : la liste range d'abord les recettes ajoutées au projet, puis les prêtes, puis les brouillons,
   puis les incomplètes. Le compte et les filtres ne changent pas.

## Critères d'acceptation

- [ ] Le lecteur de fichiers rend le `SKILL.md` de `/ezk-sprint` sans aucun avertissement de clé ; un test le
  vérifie sur un texte à plusieurs listes.
- [ ] Le gras de la règle « Human-Facing Artefact Lisibility » est rendu en gras ; un test porte sur la phrase
  réelle ; un `<script>` dans un gras reste du texte.
- [ ] La page d'un sprint sans rétro dit « pas encore de rétro » ; « Précédente » ne dépasse pas deux lignes et
  garde son titre complet au survol.
- [ ] L'en-tête d'une session dit où une fiche parkée est masquée.
- [ ] La liste des recettes range ajoutées, prêtes, brouillons, incomplètes ; le compte « N sur M » est inchangé.
- [ ] Capture avant / après jointe pour la page d'un sprint et la liste des recettes.

## Comment vérifier

- l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Annuaire → `/ezk-sprint` → Afficher (console du navigateur) ; Sprints → un sprint ; Recettes
- `pnpm --dir products/cop1/packages/web exec vitest run`

## Notes / décisions

- 2026-11-30 — Fiche née du dernier tour des 29 pages (rapports du 30 novembre). Écran seul. Hors fiche, à l'accord du PO : les cases « Mes fiches par statut » de la page Process, qui vivent dans le fichier du diagramme.
