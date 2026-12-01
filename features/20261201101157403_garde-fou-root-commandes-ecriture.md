---
id: "20261201101157403"
title: "Garde-fou --root : une commande d'écriture ne vise jamais le dossier courant par défaut sans le dire"
type: feature
priority: P2
product: mega-city
milestone: qualite
version:
labels: [theme:mission-control, dette]
status: idea
blocked:
depends: []
pr:
created: 2026-12-01
---

# 20261201101157403 — Garde-fou --root : une commande d'écriture ne vise jamais le dossier courant par défaut sans le dire

**En clair.** Les commandes qui écrivent dans la config d'un projet (`ezk config …`, `ezk dor threshold`) visent le dossier courant quand `--root` est absent. Lancée depuis le mauvais dossier, une commande écrit dans le mauvais projet sans prévenir. On ajoute un garde-fou ou un rappel.

**Si tu arrives frais.** Une commande de la méthode vise un projet : `--root <projet>`, sinon `EZK_ROOT`, sinon la racine git du dossier courant. Pour une commande en lecture, se tromper de projet est sans effet. Pour une commande d'écriture, cela modifie un fichier committé du mauvais projet.

## Contexte / Problème

Incident vécu au sprint 39 : pendant une revue, un essai de `ezk config …` lancé sans `--root`, depuis le dossier de travail de la session, a écrit deux réglages dans le `.vectorz/config.yml` de ce dossier au lieu du clone jetable visé. Restauré aussitôt, sans dommage. Le risque tient au défaut silencieux : rien ne dit quel projet est visé avant d'écrire.

## Proposition

Au choix, à trancher : une commande d'écriture imprime le projet visé avant d'écrire (« j'écris dans <racine résolue> ») ; ou elle exige `--root` quand le dossier courant n'est pas évident ; ou un rappel dans l'aide. Ne pas casser le flux courant (une écriture depuis la racine d'un projet reste valable).

## Critères d'acceptation

- [ ] Une commande d'écriture de config dit le projet visé avant d'écrire, ou exige `--root` dans le cas ambigu ; un test le vérifie.
- [ ] Le flux normal (écriture depuis la racine d'un projet) n'est pas cassé.
- [ ] La gate complète de la méthode est verte.

## Comment vérifier

- `pnpm --dir products/mega-city gate`
- sur un clone jetable : `ezk --root <clone> config review adverse skip`

## Notes / décisions

- 2026-12-01 — Dette notée à la recette du sprint 39, après l'incident. Le comportement par défaut (dossier courant) est celui de toutes les commandes de la méthode ; la nouveauté est qu'elles écrivent désormais, d'où le garde-fou.

