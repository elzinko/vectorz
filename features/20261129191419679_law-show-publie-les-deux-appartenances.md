---
id: "20261129191419679"
title: "`ezk law show --json` dit si une règle est dans la loi globale, dans celle du projet, ou dans les deux"
type: feature
priority: P3
product: mega-city
milestone: donnees-justes
version:
labels: [theme:mission-control, contrat]
status: ready
blocked:
depends: []
pr:
evidence: none # sortie de commande, aucun écran dans cette fiche
created: 2026-11-29
---

# 20261129191419679 — `ezk law show --json` dit si une règle est dans la loi globale, dans celle du projet, ou dans les deux

**En clair.** Une règle peut être portée par la loi globale du poste, par la loi du projet, ou par les deux. La méthode ne publie qu'une portée par règle. Pour une règle lue partout, l'écran ne sait donc pas dire si la loi du projet la porte aussi. On publie les deux appartenances.

**Si tu arrives frais.** La méthode publie ses données par des commandes `ezk … --json`. Mission control,
l'écran des projets, lit ces sorties et n'invente rien (ADR-086) : ce qui n'est pas publié s'affiche
« non publié ». Publier un champ de plus, c'est ce qui permet à l'écran de le montrer.

## Contexte / Problème

La page d'une règle montre « Lois qui la portent ». `ezk law show --json` publie `lois.globale`, `lois.projet` et une `portee` par règle. Pour une règle de portée « partout », la ligne de la loi du projet reste « non publié ». Voir
[La page d'une règle découpe son texte et nomme ses deux lois](done/20261129175149019_regle-texte-decoupe-et-ses-deux-lois.md).

## Valeur

La page d'une règle affiche aujourd'hui « non publié » pour la loi du projet de chaque règle lue partout. Le PO ne sait pas si son projet porte la règle. Publier les deux appartenances remplace un trou par un oui ou un non vérifiés.

## Proposition

1. Chaque règle publiée porte deux champs : présente dans la loi globale, présente dans la loi du projet.
2. Ils sont lus dans les lois compilées, pas déduits de la portée.
3. Le contrat reste dans sa version : champs ajoutés.

## Critères d'acceptation

- [ ] Pour chaque règle, la sortie dit oui ou non pour la loi globale et pour la loi du projet.
- [ ] Un projet sans loi liée donne « non » partout pour la loi du projet, sans erreur.
- [ ] Un test compare la sortie aux fichiers de loi compilés d'un projet d'essai.
- [ ] Schéma et exemple du contrat régénérés ; `board:contract --check` passe.

## Comment vérifier

- `ezk law show --json` sur vectorz : une règle lue partout dit si `.iamthelaw/ENTRY.md` la porte
- `pnpm --dir products/mega-city gate`

## Notes / décisions

- 2026-11-29 — Idée née du contrôle « prête » du sprint 35 (ezk-pm). En attendant, la page d'une règle dit « non publié » pour la loi du projet d'une règle lue partout. À confirmer par le PO.
- 2026-12-01 — Groomée en autonomie (run /goal du PO). Quatre critères, une surface (la commande) : tient dans un sprint. Le PO ne l'a pas confirmée ; elle comble un « non publié » sans rien inventer, dans le droit fil de l'objectif « Mission control dit vrai ».
