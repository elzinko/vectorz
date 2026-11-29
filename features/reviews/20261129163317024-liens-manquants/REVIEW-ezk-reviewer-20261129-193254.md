---
schema: method-review@0.2
fiche: "20261129163317024"
branch: "feat/20261129163317024-liens-manquants"
product: "cop1"
method:
  name: "ezk-sprint"
  version: "759d9dee"
status: approved
verdict: GO
relecteur: "ezk-reviewer"
date: "2026-11-29"
criteres: []
created: "2026-11-29"
---

# Review — 20261129163317024

## Résumé

GO à la seconde passe. NO-GO d'abord : le lien « voir → » de la page DoR ouvrait une liste toujours vide (identifiant d'étape passé à un filtre qui compare des libellés), alors que le compte annonçait des fiches. Corrigé : même fonction de filtre pour le compte et pour la liste ; le test clique et exige le même nombre de résultats ; mutation rejouée. Limite notée : DoD vers la Loi sur un projet dont le paquet dod n'a aucune règle en vigueur.

## Rendus

N.A.

## Matrice de validation

écran : typecheck 0, 956 tests après fusion de main

## À tester

Configuration, DoR, voir : la liste des Fiches montre le nombre annoncé ; Versions, une version, une tuile d'objectif ; Loi, pastilles de paquet

## Qualité

N.A.

## Provisioning / preview

aucun : outil local, rien à déployer

## Trouvailles

N.A.
