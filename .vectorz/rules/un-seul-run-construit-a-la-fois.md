---
id: un-seul-run-construit-a-la-fois
level: SHOULD
title: Deux runs de la méthode ne construisent pas en même temps sur vectorz
---

**En clair.** Un seul run construit à la fois sur ce dépôt. Si un autre run joue déjà sa gate
complète, le second attend, ou travaille sur autre chose sans lancer la gate complète en parallèle.
Ainsi, une gate rouge signale un vrai défaut, pas une machine saturée.

**Symptôme.** Run du 2026-12-01 : la session « pilote » jouait sa gate complète pendant que le run
« Mission control dit vrai » jouait les siennes. 48 processus `ezk` tournaient en même temps. Des tests
à vrais processus ont dépassé leur délai, et des gates sont passées au rouge sans défaut de code
(reproduit sur `main`).

**Mesure (removability).** Sur les 5 prochains runs, 0 gate rouge due à un délai dépassé sous la
charge d'un autre run.

Origine : capture `docs/captures/2026-12-01-retro-run-donnees-justes.md` (proposition 3), acceptée
par le PO le 2026-12-01. Portée : ce projet seulement.
