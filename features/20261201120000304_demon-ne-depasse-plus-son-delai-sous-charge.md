---
id: "20261201120000304"
title: Sous charge, le serveur de mission control répond « indisponible » parce qu'une commande ezk dépasse 30 secondes
type: bug
priority: P2
product: cop1
milestone: donnees-justes
version:
labels: [theme:mission-control]
status: idea
pr:
evidence: none
created: 2026-12-01
---

# 20261201120000304 — Sous charge, le serveur de mission control répond « indisponible »

**En clair.** Le 2026-12-01, la commande `cop1:verifier` a trouvé 3 écarts sur 12 contrôles. Aucun
n'était un mauvais chiffre : le serveur répondait « indisponible », parce que `ezk board show` et
`ezk now` dépassaient son délai de 30 secondes quand plusieurs commandes tournaient en même temps.
L'écran montre alors un trou au lieu des données. À groomer : mesurer, puis choisir entre un délai
plus long, une seule lecture à la fois, ou une commande plus rapide.

## Contexte / Problème

- Constaté par le développeur de `cop1:verifier` (sprint du 2026-12-01) sur vectorz et muti : routes
  `/api/board` et `/api/now` en « délai dépassé ».
- Voisine : [Le coût de `avancement` ne croît plus avec le nombre de branches](20261129215402741_avancement-cout-croit-avec-les-branches.md),
  une cause probable de la lenteur de `ezk board show`.

## Critères d'acceptation

- [ ] À groomer : une mesure du temps de `ezk board show --json` et `ezk now --json` sur vectorz, seul
  et à plusieurs en même temps, puis un critère chiffré.

## Notes

- Capturée le 2026-12-01 par le run /goal du PO, en idée : la cause n'est pas encore mesurée.
