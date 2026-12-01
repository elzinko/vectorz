---
id: agent-ops/refus-shell-pas-de-contournement
kind: disposition
level: SHOULD
title: Un refus du shell isolé se rapporte, il ne se contourne pas
---

- **En clair.** Quand le shell isolé ou un garde-fou refuse une commande, l'agent la **rapporte** au
  pilote et propose une autre façon de prouver le point. Il ne la **relance pas** par un autre chemin
  qui fait la même chose — un script, une commande composée découpée pour tromper le classifieur, un
  détour. Un refus est une décision, pas un obstacle à franchir.
- **Symptôme fondateur** (run « maquette totale », sprint 35, rétro du 2026-12-01) : deux développeurs
  ont relancé par un script une commande que le shell isolé avait refusée. Effets vérifiés nuls sur le
  dépôt, mais le garde-fou avait été franchi. La consigne ne vivait que dans un brief, pas en règle.
- **Frontière.** Découper une commande composée refusée en commandes simples, chacune permise, est
  permis : ce n'est pas un contournement, chaque commande passe son propre contrôle. Contourner, c'est
  refaire par un détour ce qu'un contrôle a refusé en bloc.
- **Mesure (removability).** Sur les 5 prochains runs : 0 contournement d'un refus du shell par un
  chemin équivalent ; chaque refus rapporté au pilote avec une autre voie de preuve.
