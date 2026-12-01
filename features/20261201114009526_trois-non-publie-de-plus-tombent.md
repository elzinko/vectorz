---
id: "20261201114009526"
title: "Trois « non publié » de plus tombent : Convoqué par un agent, et l'étape du process sur DoR et DoD"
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

# 20261201114009526 — Trois « non publié » de plus tombent : Convoqué par un agent, et l'étape du process sur DoR et DoD

**En clair.** Le contrôle final a trouvé trois endroits qui disent encore « non publié » alors que la maquette les remplit et que la donnée existe déjà dans `process show`. On les remplit, comme on a fait pour la page d'un agent.

**Si tu arrives frais.** `ezk process show --json` publie, par étape de chaque skill, les agents et les règles qui s'y jouent. L'écran le lit par `useDaemonContract(..., PROCESS_READING)` (voir `ObjetView.tsx`, bloc « Où il intervient dans le process » déjà fait). On étend cette lecture à trois blocs qui l'ignorent.

## Contexte / Problème

Relevé du contrôle du 1er déc. (rapport `scratchpad/controle-final-4/rapport.md`), écarts 1 à 3 :
- **Annuaire > Agents, colonne « Convoqué par »** (`AnnuaireTabs.tsx`) : « non publié » sur les 8 agents. La donnée existe : `process show` cite chaque agent dans ses étapes (ezk-dev → ezk-sprint·4·Code, ezk-retro·2·Round-robin). Le commentaire de source dit à tort « Non publié par la méthode : qui convoque l'agent ».
- **DoR, « Qui la remplit » et « Étape du process »** (`ObjetView.tsx`, page DoR) : « non publié ». Le process montre les étapes de grooming/prête d'ezk-backlog et leurs commandes.
- **DoD, « Étape du process »** (`ObjetView.tsx`, page DoD) : « non publié ». Les règles du paquet dod sont citées à l'étape `ezk-sprint·7·Revue adverse` ; c'est là que la DoD se joue.

## Proposition

1. **Annuaire Agents** : la colonne « Convoqué par » liste, pour chaque agent, les étapes qui le citent (`skill·num·titre`), lues dans `process show`. Aucune : « non cité dans le process » (pas « non publié »). Corrige le commentaire de source.
2. **DoR** : « Étape du process » liste les étapes de grooming et « prête » (celles d'ezk-backlog qui mènent à l'état prête) ; « Qui la remplit » nomme les commandes/agents de ces étapes, depuis `process show`. Reprend le format de la page d'un agent.
3. **DoD** : « Étape du process » liste les étapes dont `regles` cite une règle du paquet dod (→ « Sprint · 7 · Revue adverse »).
4. Chargement : « lecture… ». Process indisponible : la raison. Jamais un faux vide ni « non publié » quand la donnée est là.
5. **Interdit** : les six fichiers du diagramme (`ProcessView.tsx`, `ProcessMap.tsx`, `ProcessSections.tsx`, `processLayout.ts`, `processCrossings.ts`, `semanticZoom.ts`) ne changent pas.

## Critères d'acceptation

- [ ] Annuaire Agents : chaque agent cité dans le process affiche ses étapes ; un test avec un agent cité et un agent non cité.
- [ ] DoR : « Étape du process » et « Qui la remplit » lisent le process ; un test.
- [ ] DoD : « Étape du process » liste les étapes qui citent une règle du paquet dod ; un test (attendu « Revue adverse »).
- [ ] Un bloc sans donnée dit « non cité dans le process », jamais « non publié ».
- [ ] `git diff` vide sur les six fichiers du diagramme.
- [ ] Capture avant / après des trois endroits.

## Comment vérifier

- `pnpm --dir products/cop1/packages/web exec vitest run`
- l'adresse de l'instance de mission control → Annuaire → Agents ; Loi → DoR ; Loi → DoD

## Notes / décisions

- 2026-12-01 — Écarts 1 à 3 du contrôle final. Écran seul, donnée déjà publiée par `process show`. Restent « non publié » FIDÈLES à la maquette ou à publier par la méthode : Lancements/Fil d'une vieille session et journal d'un sprint (journal de supervision absent pour la période), règle appliquée par /ezk-product-build (absent du graphe du process). Le schéma du diagramme reste celui que le PO a gardé.
