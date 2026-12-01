---
id: development/ouvrir-le-sprint-avant-de-construire
kind: disposition
level: SHOULD
title: Un run ouvre son sprint avant de lancer le moindre développeur
---

- **En clair.** Un run autonome ouvre le sprint d'abord (`sprint.sh start --lot …`), puis lance ses
  développeurs. Dans l'autre ordre, le portier voit les branches et les dossiers du run comme « du
  travail en cours » et refuse d'ouvrir le sprint : le run se bloque lui-même.
- **Analogie.** On réserve la salle avant d'y installer les meubles. Sinon le gardien croit que
  quelqu'un l'occupe déjà.
- **La règle.** Aucun développeur délégué (`ezk-dev`) ne part avant un `START: OPENED`. Si le portier
  refuse l'ouverture, le run s'arrête sur ce refus et le remonte au PO : il ne construit pas « en
  attendant ».
- **Symptôme fondateur** (run du 2026-12-01, « Mission control dit vrai ») : sept stories construites
  et relues avant l'ouverture. Le portier a ensuite vu ces stories comme « en cours » et bloqué le
  sprint ; seul le passage outre du PO l'a débloqué, plusieurs heures après.
- **Mesure (removability).** Sur les 5 prochains runs : 0 développeur lancé avant un `start` réussi.

Origine : capture `docs/captures/2026-12-01-retro-run-donnees-justes.md` (proposition 2), acceptée par
le PO le 2026-12-01. Cible : `skill:ezk-product-build`.
