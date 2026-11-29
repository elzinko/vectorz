---
schema: method-review@0.2
fiche: "20261129175142367"
branch: "fix/20261129175142367-ajouter-un-projet-sans-simulation"
product: "cop1"
method:
  name: "ezk-sprint"
  version: "26b00f57"
status: approved
verdict: GO
relecteur: "ezk-reviewer"
date: "2026-11-29"
criteres: []
created: "2026-11-29"
---

# Review — 20261129175142367

## Résumé

GO. Trente saisies hostiles passées par un vrai shell : aucune injection, chaque valeur revient en un seul argument. La commande copiée est exactement la commande affichée. Plus aucun reste de simulation. Corrigé après revue : un tiret en tête est refusé.

## Rendus

N.A.

## Matrice de validation

écran : typecheck 0, Tests 993 passed (993) après fusion de main

## À tester

page Projets, bouton + : saisir un nom avec une apostrophe et un chemin avec une espace, copier la commande, la lancer dans un dépôt jetable

## Qualité

N.A.

## Provisioning / preview

aucun : outil local, rien à déployer

## Trouvailles

N.A.
