---
id: "20261128120000208"
title: "Le portier retient pour le run un passage outre déjà accordé sur le dossier d'une autre session"
type: feature
priority: P3
product: mega-city
milestone: qualite
version:
labels: [theme:outillage-methode, origine:retro-2026-11-28, origine:retro-2026-12-01, origine:retro-2026-12-09]
status: idea
blocked:
depends: []
pr:
evidence: none
created: 2026-11-28
---

# 20261128120000208 — Le portier retient pour le run un passage outre déjà accordé sur le dossier d'une autre session

**En clair.** Au run du 26 novembre, le portier a signalé sept fois le même dossier de travail, celui d'une autre session qui ne touchait que les dépendances. Il a fallu ressaisir le même passage outre à chaque sprint. Le premier essai a été refusé par le contrôle de sécurité de l'outil. Cette fiche fait retenir l'accord du PO pour la durée du run.

**Si tu arrives frais.** Le portier est le contrôle lancé à l'ouverture d'un sprint. Il alerte sur les dossiers de travail et les fiches en cours. Le PO peut passer outre, avec une raison journalisée.

## Contexte / Problème

Le 17 novembre, quatorze passages outre du même type pour une session parallèle. Les 24 et 25 novembre, deux de plus pour la même branche que le 26.

Le 1er décembre, run « Mission control dit vrai » : le portier a bloqué l'ouverture pour deux raisons. Le dossier Dependabot laissé depuis le 25 novembre, déjà accordé par le PO le 28 novembre. Et les propres branches de story du run, vues comme « en cours ». Seul un nouveau passage outre du PO a débloqué le sprint, plusieurs heures après.

## Proposition

Un passage outre accordé par le PO vise un dossier de travail précis. Le portier le retient jusqu'à la fin du run, tant que ce dossier ne touche aucun fichier du lot. Il ne réalerte que si ce dossier change de branche ou touche un fichier du lot. Chaque ouverture de sprint écrit une ligne « passage outre repris » dans le journal.

Deux ajouts, venus de la rétro du 1er décembre :

1. Le portier distingue les alertes des autres sessions de celles du run qui ouvre le sprint. Les branches `feat/<id>-…` dont l'id est dans le lot, et les dossiers de développeurs du run, ne bloquent pas l'ouverture.
2. Une décision durable du PO sur un dossier précis s'écrit une fois dans `.vectorz/config.yml`. Le PO l'écrit lui-même ; le portier la lit et ne réalerte plus sur ce dossier, d'un run à l'autre.

## Critères d'acceptation

- [ ] Un passage outre accordé une fois n'est pas redemandé au sprint suivant du même run.
- [ ] Le portier réalerte si le dossier signalé touche un fichier du lot.
- [ ] Chaque reprise est journalisée.
- [ ] Un nouveau run redemande l'accord, sauf pour un dossier inscrit par le PO dans `.vectorz/config.yml`.
- [ ] Une branche de story dont l'id est dans le lot ne bloque pas l'ouverture de ce lot ; un test du portier le prouve.
- [ ] Un dossier inscrit dans `.vectorz/config.yml` ne déclenche plus d'alerte ; retiré de la config, il en redéclenche une.

## Comment vérifier

- Mesure de suivi : au prochain run à plusieurs sessions, un seul passage outre par session voisine.
- Mesure de la rétro du 1er décembre : sur les 5 prochains runs, 0 blocage causé par les propres stories du run, et 0 passage outre redemandé pour un dossier déjà tranché.

## Hors périmètre

- Accorder un passage outre sans le PO.
- Écrire la décision durable à la place du PO : le portier la lit, il ne l'écrit jamais.

## Notes / décisions

- 2026-11-28 — Née de [la rétro du 28 novembre](../docs/captures/2026-11-28-retro-run-migration-maquette.md), proposition retenue par le PO.
- 2026-12-01 — Enrichie par [la rétro du 1er décembre](../docs/captures/2026-12-01-retro-run-donnees-justes.md), proposition 1 acceptée par le PO : reconnaître le travail du run et retenir une décision durable. Priorité inchangée.

- 2026-12-09 (rétro du run « Process et Règles », [capture](../docs/captures/2026-12-09-retro-run-process-et-regles.md)) : le cas revient. Aux trois ouvertures de sprint du run, le portier a levé la même alerte sur le dossier de travail `ezk-product-build-autonomy-060fc6`, vieux brouillon d'une fiche déjà intégrée. L'agent a ressaisi trois fois le même `--override` journalisé. Le PO a retenu de groomer cette fiche avant le prochain run autonome.
