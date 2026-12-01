---
schema: method-review@0.2
fiche: "20261201103302112"
branch: "feat/20261201103302112-ou-ca-joue-dans-le-process"
product: "cop1"
method:
  name: "ezk-sprint"
  version: "d18770cd"
status: approved
verdict: GO
relecteur: "ezk-reviewer"
date: "2026-12-01"
criteres: []
created: "2026-12-01"
---

# Review — 20261201103302112

## Résumé

GO. Les trois cartes compétence/agent/règle lisent process show au lieu de « non publié » ; le diagramme n'a pas bougé (diff vide sur ses six fichiers). Confronté à la vraie sortie de la commande : agents en id nu, règles en id exact sans faux positif de préfixe.

## Rendus

N.A.

## Matrice de validation

Écran : typecheck 0, 72 fichiers, 1176 tests. Story d'écran seul, méthode non touchée.

## À tester

Annuaire → une compétence / un agent / une règle → le bloc du process liste les étapes ; une règle non citée dit « aucune étape publiée ».

## Qualité

N.A.

## Provisioning / preview

aucun : outil local, rien à déployer

## Trouvailles

N.A.
