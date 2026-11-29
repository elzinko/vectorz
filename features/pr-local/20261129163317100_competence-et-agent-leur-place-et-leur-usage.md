> 🗎 Rendu de la fiche [features/20261129163317100_competence-et-agent-leur-place-et-leur-usage.md](../done/20261129163317100_competence-et-agent-leur-place-et-leur-usage.md)

# 20261129163317100 — Les pages d'une compétence et d'un agent montrent leur place dans le graphe de la méthode

**En clair.** Sur la maquette, la page d'une compétence montre un schéma de sa place dans la méthode. La
page d'un agent montre qui le convoque. Dans l'app, ces blocs n'existent pas. On les pose, branchés sur le
graphe que la méthode publie déjà.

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

1. **Convoque · compose · lance** : lu dans le graphe publié (`ezk graph query`), que le serveur local relaie
   déjà pour la carte de la méthode.
2. **Sa place dans la méthode** : un petit schéma centré sur l'objet. Ce qui le convoque est à gauche, ce
   qu'il convoque est à droite. Chaque nœud ouvre sa page. Aucun lien n'est dessiné qui ne soit pas dans le
   graphe.
3. **Agent** : le bloc « convoqué par », lu dans le même graphe.
4. Les blocs d'usage (rangée du process, lancements, sous-commandes) restent « non publié » ici. Ils font
   l'objet de la fiche sœur
   [Les pages d'une compétence et d'un agent montrent leur usage dans le projet](../20261129171614949_competence-et-agent-leur-usage-dans-le-projet.md).

## Critères d'acceptation

- [x] La page d'une compétence montre « Convoque · compose · lance » et « Sa place dans la méthode », à la
  place que leur donne la maquette.
- [x] Le schéma ne montre que des liens présents dans le graphe publié ; un test compare les deux.
- [x] Chaque nœud du schéma ouvre la page de l'objet. Un nœud n'est pas un lien de plus dans une ligne déjà
  cliquable.
- [x] La page d'un agent montre qui le convoque.
- [x] Sans lien publié pour l'objet, chaque bloc dit « non publié » et pourquoi ; jamais un schéma vide.
- [x] Capture avant / après jointe pour une compétence et pour un agent.

## Comment vérifier

- vue Compétence : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Annuaire de la méthode → `/ezk-sprint`
- `pnpm build` puis `npx vitest run products/cop1/packages/app`
- `pnpm --dir products/cop1/packages/web exec vitest run`
- Preuves d'écran : compétence [avant](../../docs/pr-evidence/20261129163317100/skill-avant.png) / [après](../../docs/pr-evidence/20261129163317100/skill-apres.png) · agent [avant](../../docs/pr-evidence/20261129163317100/agent-avant.png) / [après](../../docs/pr-evidence/20261129163317100/agent-apres.png)

## Notes / décisions

- 2026-11-29 — Contrôle « prête » (ezk-pm) : TROP GROSSE pour une story (un schéma de graphe neuf, cinq sources, deux pages). Coupée le jour même en deux fiches sœurs, sans fiche chapeau, même milestone. Celle-ci garde le graphe : « Convoque · compose · lance », « Sa place dans la méthode », agent « convoqué par ». La sœur 20261129171614949 porte l'usage. Le sprint 34 tire celle-ci ; la sœur attend (même `ObjetView`).

- 2026-11-29 — Fiche née du contrôle final. Si le graphe ou le journal ne publient pas ce qu'il faut pour un
  bloc, le bloc reste « non publié » et une story de la méthode le demande : on ne devine rien.
2026-11-29 — Livrée. Les trois blocs lisent le graphe que le serveur local relaie déjà pour la Carte de la méthode : aucune seconde lecture. Écarts assumés avec la maquette : la section « Lance » s'appelle « Utilise », le verbe que le graphe publie ; un profil qui compose une compétence s'affiche « installe » ; le schéma dessine des pastilles reliées, pas les boîtes à en-tête de famille ; il montre les voisins directs, pas la chaîne profil → paquet → règle. Les nœuds sans page (outil, commande, profil, paquet, recette) sont du texte. Données que la maquette montre et que le graphe ne publie pas : le lien compétence → étape du process, « compétence lance commande », le modèle de chaque agent convoqué. Relevé par la revue, sans bloquer : le cœur `placeModel.ts` n'a pas de test à lui (couvert par les tests de composant) ; un blanc sous la colonne courte quand une liste de règles est longue, comme sur la maquette.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran : typecheck 0, tests verts après fusion de main (voir le journal du sprint) |
| Revue adverse | ✅ ezk-reviewer GO (mutation rejouée : un lien hors graphe fait rougir le test) |
| Before / after (UI) | [compétence, avant](../../docs/pr-evidence/20261129163317100/skill-avant.png) · [après](../../docs/pr-evidence/20261129163317100/skill-apres.png) · [agent, avant](../../docs/pr-evidence/20261129163317100/agent-avant.png) · [après](../../docs/pr-evidence/20261129163317100/agent-apres.png) |
