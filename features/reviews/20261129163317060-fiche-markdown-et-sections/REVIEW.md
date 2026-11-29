---
schema: method-review@0.2
fiche: "20261129163317060"
branch: "feat/20261129163317060-fiche-markdown-et-sections"
product: "cop1"
method:
  name: "ezk-sprint"
  version: "3929fa4e"
status: approved
verdict: GO
relecteur: "ezk-reviewer"
date: "2026-11-29"
criteres: []
created: "2026-11-29"
---

# Review — 20261129163317060

## Résumé

GO. Route d'image attaquée sous dix angles : sortie du projet, liens détournés, encodages, extension trompeuse, fichier trop gros ; toutes refusées, prouvées par des tests sur de vrais fichiers. Code mort retiré après revue. Dettes antérieures, partagées avec la lecture de fichiers : pas de contrôle d'origine sur les routes de lecture ; course possible sur un dossier intermédiaire.

## Rendus

N.A.

## Matrice de validation

écran 937 tests · serveur local 720 tests · gate complète de la méthode : 2759 tests, 52 suites, code 0

## À tester

ouvrir une fiche livrée avec des captures : elles s'affichent ; demander /api/image avec un chemin hors du projet : refus 403

## Qualité

N.A.

## Provisioning / preview

aucun : outil local, rien à déployer

## Trouvailles

N.A.
