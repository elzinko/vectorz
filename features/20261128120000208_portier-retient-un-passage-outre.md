---
id: "20261128120000208"
title: "Le portier retient pour le run un passage outre déjà accordé sur le dossier d'une autre session"
type: feature
priority: P3
product: mega-city
milestone: qualite
version:
labels: [theme:outillage-methode, origine:retro-2026-11-28, origine:retro-2026-12-01, origine:retro-2026-12-09]
status: ready
blocked:
depends: []
pr:
evidence: none
created: 2026-11-28
---

# 20261128120000208 — Le portier retient pour le run un passage outre déjà accordé sur le dossier d'une autre session

**En clair.** À chaque ouverture de sprint, le portier ressort les mêmes alertes sur les mêmes dossiers, et il faut repasser outre à chaque fois : sept fois au run du 26 novembre, trois fois au run du 9 décembre. Avec cette fiche, un accord donné pendant une session vaut jusqu'à la fin de cette session, tant que le dossier visé n'a pas bougé. Un dossier qui change, ou une alerte nouvelle, bloque toujours.

**Si tu arrives frais.** Le portier (`skills/ezk-sprint/scripts/check.sh`) est le contrôle lancé à l'ouverture d'un sprint. Il alerte sur les dossiers de travail voisins (point P2) et les fiches en cours (point P3). Le PO peut passer outre (`sprint.sh start --override "<raison>"`) ; la raison s'écrit dans le journal de sprint, qui vit hors du dépôt et dure toute la session.

## Contexte / Problème

Le portier ne se souvient d'aucun accord. Chaque ouverture de sprint repart de zéro, même quand rien n'a bougé depuis l'accord précédent.

- 17 novembre : quatorze passages outre du même type, pour une session parallèle.
- 24 et 25 novembre : deux de plus pour la même branche que le 26.
- 26 novembre : sept fois le même dossier, celui d'une session qui ne touchait que les dépendances. Le premier essai a été refusé par le contrôle de sécurité de l'outil.
- 1er décembre : le portier a aussi bloqué sur les propres branches de story du run, vues comme « en cours ». Seul un nouveau passage outre a débloqué le sprint, des heures après.
- 9 décembre : trois ouvertures, trois fois les mêmes alertes. Cinq dossiers voisins (dont `ezk-product-build-autonomy-060fc6`, modifications non committées d'un brouillon déjà intégré) et une fiche en cours d'une autre session. Trois `--override` journalisés, au texte presque identique.

## Valeur

Un run autonome ne s'arrête plus pour redemander un accord déjà donné. Le PO ne tranche qu'une fois par dossier et par session. Le garde-fou reste entier : un dossier qui bouge ou une alerte nouvelle bloque toujours.

## Proposition

1. **Retenir l'accord dans la session.** Quand `start --override` passe une alerte, le journal de sprint note, pour chaque ligne d'alerte, une empreinte du dossier : son chemin, sa branche ou son commit, et un résumé de ses modifications en cours. Pour une fiche en cours (P3) : son id et son statut.
2. **Le reprendre à l'ouverture suivante.** Au `start` suivant de la même session, une alerte dont l'empreinte est déjà accordée dans le journal ne bloque plus. Le journal écrit une ligne « passage outre repris : <dossier> ». Si toutes les alertes sont reprises, le sprint s'ouvre sans `--override`.
3. **Réalerter sur tout changement.** Une empreinte différente (autre commit, autres modifications en cours, autre branche) ou une alerte jamais accordée bloque comme aujourd'hui.
4. **Ne pas bloquer sur le lot lui-même.** Une branche `feat/<id>-…` dont l'id est dans le lot qu'on ouvre n'est pas une alerte.

Choix de groom (2026-12-09) : « le dossier a changé » remplace « le dossier touche un fichier du lot ». Les fichiers du lot ne sont pas connus à l'ouverture, alors que l'empreinte se calcule sans deviner.

## Critères d'acceptation

- [ ] Au sprint suivant de la même session, une alerte déjà passée outre sur un dossier inchangé ne bloque plus ; le journal écrit « passage outre repris » avec le dossier.
- [ ] Si ce dossier a changé depuis l'accord (commit, modifications en cours ou branche), le portier réalerte et demande un nouvel accord.
- [ ] Une alerte jamais accordée bloque toujours, même quand toutes les autres sont reprises.
- [ ] Une nouvelle session (un journal neuf) redemande l'accord.
- [ ] Une branche de story dont l'id est dans le lot ne bloque pas l'ouverture de ce lot.
- [ ] Les tests de scripts du portier couvrent ces cinq cas, et `pnpm --dir products/mega-city test:scripts` est vert.

## Comment vérifier

```bash
pnpm --dir products/mega-city test:scripts
bash products/mega-city/skills/ezk-sprint/scripts/test-check-gate.sh
bash products/mega-city/skills/ezk-sprint/scripts/test-sprint-lifecycle.sh
```

- Mesure de suivi : au prochain run à plusieurs sprints, un seul `--override` par dossier voisin inchangé.
- Mesure de la rétro du 1er décembre : sur les 5 prochains runs, 0 blocage causé par les propres stories du run.

## Hors périmètre

- Accorder un passage outre sans le PO.
- Retenir un accord d'une session à l'autre : c'est la fiche « Le PO inscrit une fois dans la config un dossier à ne plus signaler » (20261209213841025), découpée de celle-ci le 2026-12-09.

## Notes / décisions

- 2026-11-28 — Née de [la rétro du 28 novembre](../docs/captures/2026-11-28-retro-run-migration-maquette.md), proposition retenue par le PO.
- 2026-12-01 — Enrichie par [la rétro du 1er décembre](../docs/captures/2026-12-01-retro-run-donnees-justes.md), proposition 1 acceptée par le PO : reconnaître le travail du run et retenir une décision durable. Priorité inchangée.

- 2026-12-09 (rétro du run « Process et Règles », [capture](../docs/captures/2026-12-09-retro-run-process-et-regles.md)) : le cas revient. Aux trois ouvertures de sprint du run, le portier a levé la même alerte sur le dossier de travail `ezk-product-build-autonomy-060fc6`, vieux brouillon d'une fiche déjà intégrée. L'agent a ressaisi trois fois le même `--override` journalisé. Le PO a retenu de groomer cette fiche avant le prochain run autonome.
- 2026-12-09 — Groomée à la demande du PO. Découpée : la décision durable dans `.vectorz/config.yml` part dans sa propre fiche (20261209213841025), pour que celle-ci tienne dans un sprint. « Touche un fichier du lot » devient « a changé depuis l'accord ». Constat : les accords sont déjà journalisés dans le journal de sprint, aucun stockage nouveau n'est requis. Priorité P3 inchangée.
- 2026-12-09 — Passée « prête » par le PO (« Oui, vas-y »), contrôle d'entrée vert.
