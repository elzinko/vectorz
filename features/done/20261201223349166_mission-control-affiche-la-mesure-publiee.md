---
id: "20261201223349166"
title: "La page d'une rétro affiche la mesure que la méthode publie"
type: feature
priority: P2
product: cop1
milestone: donnees-justes
version:
labels: [theme:mission-control, origine:verif-po-2026-12-01]
status: shipped
blocked:
depends: []
pr: "local (2116950f)"
evidence: none # flux local sans PR ; capture « après » envoyée au PO le 2026-12-01, « avant » = « mesure : non publié » sur les 4 lignes
created: 2026-12-01
---

# 20261201223349166 — La page d'une rétro affiche la mesure que la méthode publie

**En clair.** La méthode publie la mesure de chaque proposition de rétro. Mais le serveur de mission control laisse ce champ de côté. La page d'une rétro affiche donc « mesure : non publié », alors que la mesure existe. Cette fiche fait passer la mesure jusqu'à l'écran.

**Si tu arrives frais.** Une rétro produit des propositions. Chacune porte une mesure : le chiffre qui dira si elle a marché. La méthode publie les rétros par `ezk retro captures --json`. Le serveur de mission control relaie cette sortie à l'écran, champ par champ.

## Contexte / Problème

Le 1er décembre, le PO a relu la rétro du run « Mission control dit vrai » dans mission control. Ses quatre propositions affichaient « mesure : non publié ». Pourtant, `ezk retro captures --json` publie bien le champ `mesure`, depuis [la commande des rétros publie la mesure](20261129191418574_retro-captures-publie-la-mesure.md).

Le serveur ne relaie que six champs par proposition. `mesure` n'en fait pas partie. L'écran retombe alors sur une lecture du texte de la capture, par le rang. Cette lecture échoue sur la capture du jour.

## Proposition

1. Le serveur relaie le champ `mesure` de chaque proposition, tel que la méthode le publie.
2. L'écran affiche d'abord ce champ. Il ne lit le texte de la capture que pour une proposition sans mesure publiée, comme les captures anciennes.
3. Le bandeau « mesures : non publié » ne s'affiche que si une proposition reste sans mesure.

## Critères d'acceptation

- [x] Le serveur relaie `mesure` ; une méthode qui ne le publie pas encore reste acceptée.
- [x] Une proposition qui porte une mesure publiée l'affiche, même si le texte de la capture ne se lit pas.
- [x] Une proposition sans mesure publiée garde la lecture du texte par le rang.
- [x] La rétro du 1er décembre affiche ses quatre mesures, sans bandeau « non publié ».

## Comment vérifier

- `pnpm --dir products/cop1 test`
- Mission control, page Rétros, rétro « Mission control dit vrai » du 2026-12-01 : quatre lignes « mesure : … », aucun « non publié ».

## Hors périmètre

- Réécrire les captures anciennes pour leur donner une mesure.

## Notes / décisions

- 2026-12-01 — Née de la vérification du PO dans mission control. Le PO a dit « Oui, vas-y » pour la construire tout de suite.
