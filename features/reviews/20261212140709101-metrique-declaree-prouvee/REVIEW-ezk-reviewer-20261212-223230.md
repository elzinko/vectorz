---
schema: method-review@0.2
fiche: "20261212140709101"
branch: "feat/20261212140709101-metrique-declaree-prouvee"
product: "mega-city"
method:
  name: "ezk-sprint"
  version: "0.1.0"
status: approved
verdict: GO
relecteur: "ezk-reviewer"
date: "2026-12-12"
criteres:
  - n: 1
    prouve: true
    preuve: "mesure-catalogue.test.ts : un refus par cas (id ≠ nom de fichier, en_clair vide, sonde inconnue, paramètres refusés, cas absent), le message nomme le fichier et le champ"
  - n: 2
    prouve: true
    preuve: "un seul test joue toutes les métriques du catalogue ; un cas raté refuse la métrique avec le code 1 et nomme le cas"
  - n: 3
    prouve: true
    preuve: "sondes git et fichiers dans src/core/, adaptateurs dans src/io/ ; dossier hors git → sans_donnee « pas un dépôt git », clone superficiel coupé → sans donnée"
  - n: 4
    prouve: true
    preuve: "ezk help mesure liste run ; help --json → [\"run\",\"methode\"] EXIT=0 ; inconnue → code 1 ; fenêtre inversée → code 2 ; ezk-manifest.test.ts compte mesure run"
  - n: 5
    prouve: true
    preuve: "metrics/formatage-json-compte-rendu.yml et metrics/revue-dans-mauvais-dossier.yml, avec leurs cas rouge et vert"
  - n: 6
    prouve: true
    preuve: "rejoué le 2026-12-12 : 4 commits (ccbaa174, 1ba78c14, 43d15745, df543278) du 2026-11-01 au 2026-12-11 ; 2 chemins au 2026-12-11"
created: "2026-12-12"
---

# Review — 20261212140709101

## Résumé

Une métrique se déclare en YAML, sa sonde (git ou fichiers) se prouve par un cas rouge et un cas vert, et ezk mesure run la compte. Première revue NO-GO (fusion --no-ff lue du mauvais côté, fenêtre inversée qui rendait zéro), corrigée par 3fa1417c ; re-revue GO, chaque test de correctif prouvé rouge sur l'ancien code.

## Rendus

N.A.

## Matrice de validation

Tests ciblés mesure : 25/25 verts. Gate locale sur 3fa1417c : verte (lint, typecheck, 2958 tests, 52 suites de scripts). Écran : N.A., commande de la méthode.

## À tester

ezk --root . mesure run formatage-json-compte-rendu --depuis 2026-11-01 --jusqu-a 2026-12-11 → 4 commits ; sur un dossier hors git → sans_donnee, jamais 0.

## Qualité

Cinq remarques mineures, non bloquantes, portées par la fiche 20261212140709935 : confinement du chemin de cas, ReDoS de la regex sujet, message « git introuvable » pour un dossier absent, lecture de tout l'historique sans --since, commits lus sur HEAD et arbre sur la ligne principale.

## Provisioning / preview

Aucun.

## Trouvailles

N.A.
