---
id: "20261129171614949"
title: "Les pages d'une compétence et d'un agent montrent leur usage dans le projet"
type: feature
priority: P3
product: cop1
milestone: board
version:
labels: [theme:mission-control, annuaire]
status: idea
blocked:
depends: ["20261129163317100"]
pr:
evidence: before-after
created: 2026-11-29
---

# 20261129171614949 — Les pages d'une compétence et d'un agent montrent leur usage dans le projet

**En clair.** Sur la maquette, la page d'une compétence dit aussi ce qu'elle a fait dans le projet : ses
étapes du process, son dernier lancement, ses sous-commandes. La page d'un agent dit dans quel lancement il a
servi. Dans l'app, ces blocs restent « non publié ». On les branche sur ce que la méthode publie.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Un bouton n'existe que si une commande de la
méthode aboutit. La maquette du PO est la référence d'écran : mêmes blocs, même ordre, mêmes formes.

## Contexte / Problème

Le contrôle final du 29 novembre relève ces blocs absents ou vides : « Sa rangée du process » et « Dans ce
projet aujourd'hui » sur une compétence ; « dans le dernier lancement » sur un agent ; la liste des
sous-commandes. La fiche sœur
[Les pages d'une compétence et d'un agent montrent leur place dans le graphe de la méthode](done/20261129163317100_competence-et-agent-leur-place-et-leur-usage.md)
pose le schéma et les liens. Celle-ci pose l'usage. Elle a été coupée de la première, trop grosse pour une
story.

## Proposition

1. **Sa rangée du process** : les étapes que `ezk process show --json` rattache à la compétence, avec un lien
   « Voir tout le process → ». Le diagramme de la page Process ne change pas.
2. **Dans ce projet aujourd'hui** : le dernier lancement du journal de supervision qui nomme la compétence,
   et les profils qui l'installent. Sans lancement connu : « non publié », avec la raison.
3. **Agent** : « dans le dernier lancement », lu dans le même journal.
4. **Sous-commandes** d'une compétence : lues dans `ezk help --json`, au domaine de même nom que la
   compétence (`sprint` pour `/ezk-sprint`). Sans domaine de ce nom : « non publié », avec la raison.

## Critères d'acceptation

- [ ] La page d'une compétence montre sa rangée du process, lue dans `ezk process show --json` ; le lien
  ouvre la page Process.
- [ ] « Dans ce projet aujourd'hui » nomme le dernier lancement connu, ou dit « non publié » et pourquoi.
- [ ] Les sous-commandes viennent de `ezk help --json` ; un test compare la liste affichée à la commande.
- [ ] La page d'un agent montre son dernier lancement, ou « non publié » et pourquoi.
- [ ] Aucun fichier du diagramme Process n'est modifié.
- [ ] Capture avant / après jointe pour une compétence et pour un agent.

## Comment vérifier

- vue Compétence : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Annuaire de la méthode → `/ezk-sprint`
- `pnpm build` puis `npx vitest run products/cop1/packages/app`
- `pnpm --dir products/cop1/packages/web exec vitest run`

## Notes / décisions

- 2026-11-29 — Née de la coupe de la fiche sœur au contrôle « prête » (ezk-pm) : un schéma de graphe neuf,
  cinq sources et deux pages ne tenaient pas dans une story. Si le journal ou le process ne publient pas ce
  qu'il faut pour un bloc, le bloc reste « non publié » et une story de la méthode le demande.
