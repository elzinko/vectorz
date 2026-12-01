---
id: arreter-instance-de-preuve
level: SHOULD
title: Une instance de mission control lancée pour une preuve s'arrête dès la capture faite
---

**En clair.** Une instance de mission control lancée pour une capture ou une vérification s'arrête
dès que la preuve est prise. Chaque instance relit toute la méthode (`ezk board show`, 13 à 30 s) :
laissée ouverte, elle ralentit toutes les autres et fait dépasser leurs délais.

**Symptôme.** Run du 2026-12-01 : des instances de preuve restaient ouvertes après leur capture. Elles
relançaient `ezk board show` en boucle et aggravaient les délais dépassés de l'instance du PO, qui a
alors affiché « 0 fiche » pour vectorz et muti.

**Mesure (removability).** 0 instance de mission control de preuve encore ouverte à la fin d'un run.

Origine : capture `docs/captures/2026-12-01-retro-run-donnees-justes.md` (proposition 4), acceptée
par le PO le 2026-12-01. Portée : ce projet seulement.
