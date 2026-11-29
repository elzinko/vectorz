---
id: "20261129163317100"
title: "Les pages d'une compétence et d'un agent montrent leur place dans la méthode et leur usage ici"
type: feature
priority: P2
product: cop1
milestone: board
version:
labels: [theme:mission-control, annuaire]
status: idea
blocked:
depends: ["20261128093846655", "20261128124923463"]
pr:
evidence: before-after
created: 2026-11-29
---

# 20261129163317100 — Les pages d'une compétence et d'un agent montrent leur place dans la méthode et leur usage ici

**En clair.** Sur la maquette, la page d'une compétence montre un schéma de sa place dans la méthode, puis ce
qu'elle a fait dans le projet. La page d'un agent montre qui le convoque. Dans l'app, ces blocs n'existent
pas. On les pose, branchés sur le graphe de la méthode et sur le journal.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Un bouton n'existe que si une commande de la
méthode aboutit. La maquette du PO est la référence d'écran : mêmes blocs, même ordre, mêmes formes.

## Contexte / Problème

Le contrôle final du 29 novembre relève trois blocs absents : « Sa place dans la méthode » et « Dans ce projet
aujourd'hui » sur une compétence ; « Compétences · observé à l'exécution » sur un agent. Deux cartes
existantes restent « non publié » : « Sa rangée du process » et « Convoque · compose · lance ». Or la méthode
publie son graphe (`ezk graph query`, `ezk graph project`), que le serveur local relaie déjà pour la carte de
la méthode, et le journal de supervision nomme les lancements.

## Proposition

1. **Convoque · compose · lance** et **Sa place dans la méthode** : lus dans le graphe publié. Le schéma est
   un petit graphe centré sur l'objet : ce qui le convoque à gauche, ce qu'il convoque à droite. Chaque nœud
   ouvre sa page. Aucune arête n'est dessinée qui ne soit pas dans le graphe.
2. **Sa rangée du process** : les étapes que `ezk process show --json` rattache à la compétence, avec un lien
   « Voir tout le process → ».
3. **Dans ce projet aujourd'hui** : le dernier lancement du journal qui nomme la compétence, et les profils
   qui l'installent. Sans lancement connu : « non publié », avec la raison.
4. **Agent** : « convoqué par », lu dans le graphe ; « dans le dernier lancement », lu dans le journal.
5. Sous-commandes d'une compétence : lues dans `ezk help --json`.

## Critères d'acceptation

- [ ] La page d'une compétence montre les quatre blocs de la maquette, dans son ordre.
- [ ] Le schéma ne montre que des liens présents dans le graphe publié ; un test compare les deux.
- [ ] Chaque nœud du schéma ouvre la page de l'objet.
- [ ] La page d'un agent montre qui le convoque.
- [ ] Sans donnée publiée, chaque bloc dit « non publié » et pourquoi ; jamais un schéma vide.
- [ ] Capture avant / après jointe pour une compétence et pour un agent.

## Comment vérifier

- vue Compétence : http://localhost:5274 → Annuaire de la méthode → `/ezk-sprint`
- `pnpm build` puis `npx vitest run products/cop1/packages/app`
- `pnpm --dir products/cop1/packages/web exec vitest run`

## Notes / décisions

- 2026-11-29 — Fiche née du contrôle final. Si le graphe ou le journal ne publient pas ce qu'il faut pour un
  bloc, le bloc reste « non publié » et une story de la méthode le demande : on ne devine rien.
