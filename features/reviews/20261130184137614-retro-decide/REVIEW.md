---
schema: method-review@0.2
fiche: "20261130184137614"
branch: "feat/20261130184137614-retro-decide"
product: "cop1"
method:
  name: "ezk-sprint"
  version: "d3eb7db1"
status: approved
verdict: GO
relecteur: "ezk-reviewer"
date: "2026-12-01"
criteres: []
created: "2026-12-01"
---

# Review — 20261130184137614

## Résumé

GO en seconde passe. La commande écrit la décision du PO sur une proposition de rétro et rien d'autre ; 63 propositions réelles rejouées à l'octet près. Premier passage NO-GO : une décision écrite en bloc sur plusieurs lignes abîmait la capture sous --force avec un code de succès, et la cible n'était pas confinée au dossier des captures. Les deux sont corrigés, avec un filet de relecture avant écriture.

## Rendus

N.A.

## Matrice de validation

Sur l'état fusionné avec main : écran 1144 tests, serveur local 728, gate complète de la méthode 2812 tests et 52 suites. Refus rejoués au vrai CLI, code relevé à part : 1, 1, 2, 2, 1. Confinement : chemin sortant, sous-dossier, casse, lien symbolique sortant, nom non conforme, tous refusés.

## À tester

Rétros → une rétro avec une proposition en attente → Trancher : les deux commandes s'affichent avec le chemin et le rang. Sur un clone jetable seulement : lancer la commande, puis ezk retro captures --check.

## Qualité

N.A.

## Provisioning / preview

aucun : outil local, rien à déployer

## Trouvailles

N.A.
