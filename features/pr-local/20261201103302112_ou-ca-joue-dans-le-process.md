> 🗎 Rendu de la fiche [features/20261201103302112_ou-ca-joue-dans-le-process.md](../done/20261201103302112_ou-ca-joue-dans-le-process.md)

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

- [x] La page d'une compétence montre ses étapes du process ; un test avec un skill qui a des étapes et un outil qui n'en a pas.
- [x] La page d'un agent montre les étapes où il intervient ; un test avec un agent cité et un agent non cité.
- [x] La page d'une règle montre les étapes qui la citent ; un test avec une règle citée (par ex. `documentation-guidelines/human-facing-lisibility` à l'étape « Capturer » d'ezk-backlog) et une règle non citée (« aucune étape publiée », pas « non publié »).
- [x] Chaque liste a un lien vers Process ; une ligne = une seule cible.
- [x] Pendant la lecture : « lecture… » ; process indisponible : la raison. Jamais un faux vide.
- [x] `git diff` ne montre aucun changement dans les six fichiers du diagramme.
- [x] Capture avant / après des trois pages.

## Comment vérifier

- `pnpm --dir products/cop1/packages/web exec vitest run`
- l'adresse de l'instance de mission control → Annuaire → une compétence, un agent, une règle
- Preuves d'écran : compétence [avant](../../docs/pr-evidence/20261201103302112/avant-competence.png) / [après](../../docs/pr-evidence/20261201103302112/apres-competence.png) · agent [avant](../../docs/pr-evidence/20261201103302112/avant-agent.png) / [après](../../docs/pr-evidence/20261201103302112/apres-agent.png) · règle [avant](../../docs/pr-evidence/20261201103302112/avant-regle.png) / [après](../../docs/pr-evidence/20261201103302112/apres-regle.png) · règle non citée [après](../../docs/pr-evidence/20261201103302112/apres-regle-non-citee.png)

## Notes / décisions

- 2026-12-01 — Fiche née du dernier contrôle du /goal : la maquette marque ces trois blocs « à publier par la méthode : process show » ; la méthode le publie déjà, c'est l'écran qui ne le lisait pas. Écran seul. Le nom d'un objectif reste « non publié » comme dans la maquette (déclaration PO), « Installer » reste sans objet (aucun second plugin).
2026-12-01 — Livrée, écran seul. Les trois cartes « Sa rangée du process » (compétence), « Où il intervient dans le process » (agent) et « Où elle joue dans le process » (règle) lisaient « non publié » ; elles lisent maintenant ezk process show --json par le même hour que le diagramme (useDaemonContract, PROCESS_READING) et listent les étapes : une compétence montre les étapes de son skill ; un agent les étapes dont la méthode le cite (tous skills confondus) ; une règle les étapes qui citent son id exact, sans faux positif de préfixe. Une règle non citée dit « aucune étape publiée », jamais « non publié » (la donnée EST publiée). Pendant la lecture : « lecture… » ; process indisponible : la raison. Un lien « Voir le process → » par carte, une ligne = une seule cible. Le diagramme n'a pas bougé : diff vide sur ses six fichiers.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran : typecheck 0, 72 fichiers, 1176 tests ; story d'écran seul, méthode non touchée |
| Revue adverse | ✅ ezk-reviewer GO ; une remarque non bloquante sur la robustesse d'un test de timing |
| Before / after (UI) | compétence [avant](../../docs/pr-evidence/20261201103302112/avant-competence.png) / [après](../../docs/pr-evidence/20261201103302112/apres-competence.png) · agent [avant](../../docs/pr-evidence/20261201103302112/avant-agent.png) / [après](../../docs/pr-evidence/20261201103302112/apres-agent.png) · règle [avant](../../docs/pr-evidence/20261201103302112/avant-regle.png) / [après](../../docs/pr-evidence/20261201103302112/apres-regle.png) |
