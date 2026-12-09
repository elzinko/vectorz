---
date: 2026-12-01
session: "main / vectorz"
type: problème
---

# Mission control : deux données fausses sur le projet samplerz

Constaté le 2026-12-01 vers 14 h 15, page « Vue d'ensemble » du projet samplerz (daemon cop1 lancé par scripts/cop1-dev.sh depuis le worktree ezk-product-build-autonomy-060fc6, web sur le port 5286).

1. La vignette « Dernière rétro » de samplerz affiche la dernière rétro de VECTORZ (« Run /goal « implémenter la maquette en totalité » (sprints 29 à 40) »). Juste avant, elle affichait « 42 rétros, dates non publiées ». Or `ezk --root /Users/elzinko/git/samplerz retro captures --json` rend bien les captures de samplerz, dont docs/captures/2026-12-01-retro-run-autonome-3-sprints.md (date 2026-12-01). Piste : products/cop1/packages/web/src/board/ProjectCard.tsx, `useDaemonContract(project.name, RETROS_READING)` — la lecture des rétros semble répondre pour le projet du daemon, pas pour le projet affiché.

2. « 77 livrées depuis v0.9.5 » alors que samplerz n'a que 77 fiches livrées au total : le compte « depuis la dernière étiquette » reprend toutes les livrées. Le tag v0.9.5 existe dans le dépôt samplerz. Piste : `sinceCounts(project)` dans ProjectCard.tsx et `versionsPage.prochaineCoupe`.

Côté samplerz, déjà corrigé ce jour : objectifs déclarés dans features/milestones/, versions au format vX.Y.Z (features/versions/), suivi branché (.mcp.json local, watch_roots du cop1.config.yaml du checkout principal — le daemon en cours tourne depuis un worktree et ne le voit pas avant redémarrage).


## Mise à jour du 2026-12-01, 14 h 30 — diagnostic précis

1. **Dernière rétro : ce n'est PAS une donnée fausse.** `/api/retros/samplerz` rend bien les captures de
   samplerz, et la vignette affiche la bonne rétro une fois la page posée. Ce que j'ai vu est un éclair :
   juste après le changement de projet, `useDaemonContract` rend encore l'état du projet précédent
   pendant un rendu. Défaut d'affichage mineur (réinitialiser l'état quand `projectName` change).

2. **« 78 livrées depuis v0.9.5 » : écart de contrat, pas de calcul.** `prochaineCoupe.livrees`
   (`src/core/coupe.ts`, `livreesDepuis`) reprend TOUTES les fiches rangées dans `features/done/` depuis
   l'étiquette, closes comprises : 78 pour samplerz, dont 3 remplacées ou découpées ; 75 vraiment
   livrées. C'est voulu par le test `src/__tests__/board-contract.test.ts:149` (la fiche « Remplacée »
   y figure). Mais la tuile du mission control l'affiche sous « livrées depuis vX », avec l'aide
   « Fiches livrées pas encore étiquetées ». Deux sorties possibles, à trancher :
   - filtrer `status: shipped` dans `livreesDepuis` : patch prêt à côté de cette note,
     `.git/ezk/retro-notes/livrees-depuis-sans-closes.patch` (code + test unitaire). Il casse 4 tests
     de contrat qui attendent l'ancien sens (board-contract ×3, now-alertes-nouvelles ×1) : à mettre à
     jour avec `pnpm board:contract --write` ;
   - ou garder le contrat et renommer la tuile (« rangées depuis vX »).
