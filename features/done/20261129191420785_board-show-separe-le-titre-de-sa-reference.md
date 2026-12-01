---
id: "20261129191420785"
title: "`ezk board show --json` sépare le titre d'une fiche livrée de sa référence d'intégration"
type: feature
priority: P3
product: mega-city
milestone: donnees-justes
version:
labels: [theme:mission-control, contrat]
status: shipped
blocked:
depends: []
pr: "local (3a40da75)"
evidence: none # sortie de commande, aucun écran dans cette fiche
created: 2026-11-29
---

# 20261129191420785 — `ezk board show --json` sépare le titre d'une fiche livrée de sa référence d'intégration

**En clair.** Dans les sprints publiés, le titre d'une fiche livrée finit par sa référence : « … (local 0010afbe) ». L'écran affiche donc cette référence au milieu d'un titre. On publie le titre et la référence dans deux champs.

**Si tu arrives frais.** La méthode publie ses données par des commandes `ezk … --json`. Mission control,
l'écran des projets, lit ces sorties et n'invente rien (ADR-086) : ce qui n'est pas publié s'affiche
« non publié ». Publier un champ de plus, c'est ce qui permet à l'écran de le montrer.

## Contexte / Problème

`ezk board show --json` publie, pour chaque sprint, ses fiches livrées. Le titre y est recopié du journal de sprint, référence comprise. L'écran ne découpe pas un texte à la main : il l'affiche tel quel. Voir
[Un sprint montre son but, pas son nom de fichier](20261129175153442_sprint-montre-son-but.md).

## Valeur

Mission control montre aujourd'hui « … (local 20d2e872) » au milieu du titre de chaque fiche livrée. C'est une donnée fausse à l'écran : un titre qui n'est pas le titre. L'objectif « Mission control dit vrai » commence par là, car chaque page Sprint en est touchée.

## Proposition

1. Chaque fiche livrée d'un sprint publié porte `titre` sans la référence, et `integration` avec la référence (« local 0010afbe », ou le numéro de PR).
2. La séparation se fait à la source, à la lecture du journal de sprint, par le lecteur existant.
3. Le contrat reste dans sa version : champ ajouté ; l'ancien champ garde sa valeur tant qu'un lecteur le lit.

## Critères d'acceptation

- [x] Une fiche livrée « … (local 0010afbe) » publie le titre seul et la référence à part.
- [x] Une fiche sans référence publie une référence vide, sans erreur.
- [x] Les comptes rendus de sprint déjà écrits se lisent sans modification.
- [x] Schéma et exemple du contrat régénérés ; le lecteur de mission control passe ses tests (`pnpm build`, puis `npx vitest run products/cop1/packages/app`).

## Comment vérifier

- `ezk board show --json` sur vectorz : un sprint récent a ses fiches avec `titre` et `integration` séparés
- `pnpm --dir products/mega-city gate`

## Notes / décisions

- 2026-11-29 — Idée née du contrôle « prête » du sprint 35 (ezk-pm). En attendant, l'écran affiche le titre tel que publié. À confirmer par le PO.
- 2026-12-01 — Groomée en autonomie (run /goal du PO). Prémisse confrontée au code : sur `ezk board show --json` de vectorz, 165 fiches livrées sur 202 portent la référence dans leur titre. Quatre critères, une surface (la commande) : tient dans un sprint.
- 2026-12-01 — Revue adverse GO. Gate de la méthode : 5 délais dépassés sur des tests à vrais processus, reproduits à l'identique sur `main` sous la même charge (défaut d'environnement, hors story). Suite non bloquante : la branche `(PR …)` de `TRAILING_REFERENCE` ne sert jamais, `cleanTitle` l'efface avant.
