---
id: "20261201103302112"
title: "Compétence, agent et règle montrent où ils jouent dans le process (depuis process show)"
type: feature
priority: P2
product: cop1
milestone: board
version:
labels: [theme:mission-control, finitions]
status: ready
blocked:
depends: []
pr:
evidence: before-after
created: 2026-12-01
---

# 20261201103302112 — Compétence, agent et règle montrent où ils jouent dans le process (depuis process show)

**En clair.** Trois pages disent encore « non publié » là où la maquette met « à publier par la méthode : process show ». La méthode publie pourtant déjà la donnée : `process show --json` liste, par étape, le skill qui la joue, ses agents et ses règles. On remplit les trois blocs depuis cette donnée, sans toucher au diagramme.

**Si tu arrives frais.** Mission control n'invente rien (ADR-086) : il lit ce que la méthode publie. La page d'un objet de la Loi (compétence, agent, règle) est rendue par `ObjetView.tsx`. Le process de la méthode (skills, étapes, agents, règles par étape) se lit par le hook `useDaemonContract(..., PROCESS_READING)`, déjà utilisé par le diagramme `ProcessMap.tsx`. Le diagramme ne doit pas bouger.

## Contexte / Problème

Dans `ObjetView.tsx`, trois cartes affichent `<NonPublie />` avec l'info « La méthode ne publie pas encore le process par compétence ni par agent » :
- « Sa rangée du process » (page d'une compétence) ;
- « Où il intervient dans le process » (page d'un agent) ;
- « Où elle joue dans le process » (page d'une règle).

Cette info est périmée : `ezk process show --json` publie `skills[].etapes[]` avec `joueePar`, `agents` et `regles`. La donnée est déjà parsée côté écran (`processShow.ts`) et lue par `ProcessSections.tsx`.

## Proposition

1. Les trois cartes lisent le process de la méthode par `useDaemonContract(project.name, PROCESS_READING)`, comme le diagramme.
2. **Compétence** (un skill) : liste ses étapes (`skills[].etapes` du skill dont l'id correspond), chacune « n · titre », avec un lien vers Process. Skill absent du process (un outil hors flux) : le dire en clair.
3. **Agent** : liste les étapes dont `etape.agents` (ou `joueePar`) cite cet agent, « skill · n · titre ». Aucune : le dire.
4. **Règle** : liste les étapes dont `etape.regles` cite l'id de la règle, « skill · n · titre ». Aucune : « cette règle n'est rattachée à aucune étape publiée » (pas « non publié » : la donnée EST publiée, la règle n'y est simplement pas citée).
5. Chargement : « lecture… ». Process indisponible : la raison, pas un faux vide. L'info des cartes est mise à jour (la source est `process show`).
6. **Interdit** : les fichiers du diagramme (`ProcessView.tsx`, `ProcessMap.tsx`, `ProcessSections.tsx`, `processLayout.ts`, `processCrossings.ts`, `semanticZoom.ts`) ne changent pas.

## Critères d'acceptation

- [ ] La page d'une compétence montre ses étapes du process ; un test avec un skill qui a des étapes et un outil qui n'en a pas.
- [ ] La page d'un agent montre les étapes où il intervient ; un test avec un agent cité et un agent non cité.
- [ ] La page d'une règle montre les étapes qui la citent ; un test avec une règle citée (par ex. `documentation-guidelines/human-facing-lisibility` à l'étape « Capturer » d'ezk-backlog) et une règle non citée (« aucune étape publiée », pas « non publié »).
- [ ] Chaque liste a un lien vers Process ; une ligne = une seule cible.
- [ ] Pendant la lecture : « lecture… » ; process indisponible : la raison. Jamais un faux vide.
- [ ] `git diff` ne montre aucun changement dans les six fichiers du diagramme.
- [ ] Capture avant / après des trois pages.

## Comment vérifier

- `pnpm --dir products/cop1/packages/web exec vitest run`
- l'adresse de l'instance de mission control → Annuaire → une compétence, un agent, une règle

## Notes / décisions

- 2026-12-01 — Fiche née du dernier contrôle du /goal : la maquette marque ces trois blocs « à publier par la méthode : process show » ; la méthode le publie déjà, c'est l'écran qui ne le lisait pas. Écran seul. Le nom d'un objectif reste « non publié » comme dans la maquette (déclaration PO), « Installer » reste sans objet (aucun second plugin).
