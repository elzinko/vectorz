---
id: "20261201120000302"
title: L'Annuaire de la méthode se lit dans la page Process, à côté du déroulé
type: feature
priority: P1
product: cop1
milestone: board
version:
labels: [theme:mission-control]
status: shipped
pr: "local (8abdd042)"
evidence: before-after
created: 2026-12-01
---

# 20261201120000302 — L'Annuaire de la méthode rejoint la page Process

**En clair.** Aujourd'hui, la méthode se lit à deux endroits du menu. La page Process d'un projet
montre le déroulé : les étapes, l'équipe, les appels. L'Annuaire de la méthode, dans le groupe
Global, montre les définitions : compétences, agents, règles, profils, commandes, glossaire. Le PO
demande de les réunir. La page Process porte deux onglets : « Le déroulé » et « L'annuaire ». Le
menu Global ne garde que Projets. Une seule porte pour comprendre la méthode.

**Si tu arrives frais.** Mission control est l'app web de cop1 (`products/cop1/packages/web`). Le menu
est dans `Board.tsx` (`GLOBAL_NAV`, `PROJECT_NAV`). La page Process est `ProcessView.tsx`, l'Annuaire
`AnnuaireView.tsx` et ses onglets `AnnuaireTabs.tsx`.

## Contexte / Problème

- Le menu a deux groupes. Global : Projets et Annuaire de la méthode. Projet : Vue d'ensemble,
  Objectifs, Fiches, Process, Loi, etc. (`Board.tsx`, constaté le 2026-12-01).
- Process et l'Annuaire parlent du même objet : la méthode. Le lecteur doit savoir lequel ouvrir.
  Process montre déjà les agents de l'équipe ; l'Annuaire les redéfinit ailleurs.
- Demande du PO, 2026-12-01 : « réunir l'onglet Annuaire de la méthode dans la partie Process ».

## Valeur

Un menu plus court et une seule entrée pour comprendre la méthode : on lit le déroulé, puis on
bascule sur les définitions sans changer de page. C'est l'objectif « Mission control lisible ».

## Proposition

- La page Process porte deux onglets en tête : « Le déroulé » (le contenu actuel, inchangé) et
  « L'annuaire » (le contenu actuel de l'Annuaire, ses six onglets internes inchangés).
- Le groupe Global du menu ne garde que Projets.
- Tout lien qui ouvrait l'Annuaire ouvre Process sur l'onglet « L'annuaire », au même endroit
  qu'avant (onglet Règles sur une catégorie, retour depuis la page d'un objet, Carte, Catalogue).
- Le fil d'Ariane dit « Process › L'annuaire ».

## Critères d'acceptation

- [x] Le menu Global ne montre plus « Annuaire de la méthode » ; il montre Projets seul.
- [x] La page Process montre les onglets « Le déroulé » et « L'annuaire » ; « Le déroulé » s'ouvre
  par défaut et montre le contenu actuel de Process.
- [x] L'onglet « L'annuaire » montre les six onglets de l'Annuaire (Compétences, Agents, Règles,
  Profils, Commandes, Glossaire) avec leurs données.
- [x] Les liens qui menaient à l'Annuaire (page Loi, retour depuis un objet, Carte, Catalogue)
  ouvrent Process sur « L'annuaire », et l'onglet Règles garde sa catégorie d'ouverture.
- [x] Les tests du web couvrent ces quatre points et la gate de cop1 est verte.

## Comment vérifier

- Avant : ![L'Annuaire dans le menu Global](../../docs/pr-evidence/20261201120000302/annuaire-before.png)
- Après : ![L'Annuaire en onglet de Process](../../docs/pr-evidence/20261201120000302/annuaire-after.png)

- `pnpm cop1:dev`, ouvrir mission control : le menu Global n'a plus l'Annuaire.
- vue process : ouvrir Process d'un projet, basculer sur « L'annuaire », ouvrir une règle, revenir.
- Depuis la page Loi, « Annuaire de la méthode → » ouvre Process sur l'annuaire.

## Notes

- Fiche créée et groomée le 2026-12-01 par le run /goal du PO. Une surface touchée (l'écran), cinq
  critères : tient dans un sprint.
