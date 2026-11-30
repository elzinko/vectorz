---
schema: method-review@0.2
fiche: "20261130174556192"
branch: "feat/20261130174556192-process-cases-ouvrent-les-fiches"
product: "cop1"
method:
  name: "ezk-sprint"
  version: "9f478fac"
status: approved
verdict: GO
relecteur: "ezk-reviewer"
date: "2026-11-30"
criteres: []
created: "2026-11-30"
---

# Review — 20261130174556192

## Résumé

GO. Les cinq cases de la page Process ouvrent les Fiches sur leur étape ; le compte d'une case est celui de la page ouverte ; le schéma du process n'a aucun diff. Un point relevé puis corrigé : une recherche restée dans la barre du haut désalignait la case et la page.

## Rendus

N.A.

## Matrice de validation

Gate locale : typecheck 0, 72 fichiers, 1129 tests. Égalité des comptes prouvée sur des données où le process et la liste diffèrent, et rejouée sur les données réelles de vectorz. Test d'intégration de la recherche vidée, vérifié par mutation.

## À tester

Process → cliquer chaque case ; taper une recherche dans la barre du haut, revenir sur Process, cliquer une case : la recherche est vidée et la page montre le compte de la case.

## Qualité

N.A.

## Provisioning / preview

aucun : outil local, rien à déployer

## Trouvailles

N.A.
