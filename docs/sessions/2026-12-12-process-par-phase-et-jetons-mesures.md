---
fiches: 20261209070145541, 20261209070145678, 20261209070145805, 20261008182705779, 20261212143926809, 20261212144333111, 20261128120000208
branche: claude/awesome-wiles-fbbedd
debut: 2026-12-12
fin: 2026-12-12
sprints: [110, 111]
comptesRendus: [docs/sprints/2026-12-12-sprint-les-jetons-d-un-sprint-sont-vraiment-mesures.md, docs/sprints/2026-12-12-sprint-le-compte-rendu-compte-depuis-l-ouverture-du-spr.md]
---

# La page Process par phase, puis des jetons de sprint mesurés juste

## En clair

La session a commencé le 9 décembre par un run de trois fiches sur la page Process et la page Règles.
Elle a fini le 12 décembre en réparant la mesure des jetons d'un sprint : le compte rendu trouve
maintenant les bons transcripts, compte chaque réponse une seule fois et inclut les sous-agents.
Tout est livré et poussé sur GitHub ; la session a aussi lancé le run de la milestone « promesses
mesurées » dans une autre session.

L'en-tête ci-dessus vient de l'extracteur. Il ne voit que le dernier sprint ouvert sur la branche :
les trois sprints du 9 décembre n'y figurent pas, leurs comptes rendus sont listés plus bas.

## Ce qui a été livré

- [Process : la vue d'ensemble montre le compte de chaque phase, le détail vient au zoom](../../features/done/20261209070145541_process-vue-d-ensemble-compte-par-phase.md) — local (adb2441c)
- [Une seule page Règles : « Loi » change de nom et réunit les règles en vigueur et le catalogue](../../features/done/20261209070145678_une-seule-page-regles.md) — local (91569732)
- [Process : le panneau d'une étape ouvre la page de ses agents et de ses règles](../../features/done/20261209070145805_panneau-d-etape-ouvre-agents-et-regles.md) — local (f9902725)
- [Les jetons d'un sprint sont vraiment mesurés : le compte rendu trouve les transcripts de la session](../../features/done/20261008182705779_adaptateur-cout-tokens-observabilite.md) — local (e1431abe)
- [Le compte rendu d'un sprint compte depuis son ouverture, pas depuis le run d'une autre session](../../features/done/20261212143926809_compte-rendu-date-par-l-ouverture-pas-un-vieux-run.md) — local (cd488416)
- [Les jetons d'une réponse du modèle comptent une seule fois, et ceux des sous-agents comptent aussi](../../features/done/20261212144333111_chaque-reponse-compte-une-fois-sous-agents-compris.md) — local (93c5f483)

Groomée et passée prête, pas construite :
[Le portier retient pour le run un passage outre déjà accordé sur le dossier d'une autre session](../../features/20261128120000208_portier-retient-un-passage-outre.md).

## Comptes rendus de sprint

- [Process : un compte par phase, le détail au zoom](../sprints/2026-12-09-sprint-process-un-compte-par-phase-le-detail-au-zoom.md)
- [Une seule page Règles](../sprints/2026-12-09-sprint-une-seule-page-regles.md)
- [Le panneau d'une étape mène aux définitions](../sprints/2026-12-09-sprint-le-panneau-d-une-etape-mene-aux-definitions.md)
- [Les jetons d'un sprint sont vraiment mesurés](../sprints/2026-12-12-sprint-les-jetons-d-un-sprint-sont-vraiment-mesures.md)
- [Le compte rendu compte depuis l'ouverture du sprint](../sprints/2026-12-12-sprint-le-compte-rendu-compte-depuis-l-ouverture-du-spr.md)

## Galères & gestes (labo)

- `ezk backlog ship` stage lui-même ses fichiers : ne pas enchaîner `git add -A features`, qui échoue sur BACKLOG.md (gitignoré) et casse la chaîne `&&` sans bruit.
- `sprint.sh close` écrit le JSON du compte rendu sans le formater : `pnpm lint` (biome) tombe ensuite. Formater ce fichier dans un commit séparé.
- `ezk review emit --fiche` attend l'id de la fiche, pas son chemin : avec un chemin, il crée `features/reviews/features/<fichier>.md/`. Ce dossier fautif existait déjà dans main (deux revues d'octobre) : ne pas le supprimer en rangeant le sien.
- `ezk review emit` en mode local exige --product, --method-name, --method-version, --resume, --matrice, --a-tester, --provisioning : sans eux il sort une option à la fois. Geste : tout passer d'un coup (script d'aide dans le scratchpad de session).
- `ezk forge integrate` supprime la branche de session si elle est absorbée : la recréer depuis main avant `sprint.sh close` (le journal est rangé par nom de branche).
