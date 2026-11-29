---
id: "20261129163317024"
title: "Les liens de la maquette qui manquent entre les pages"
type: feature
priority: P2
product: cop1
milestone: board
version:
labels: [theme:mission-control, habillage]
status: ready
blocked:
depends: ["20261128124923463"]
pr:
evidence: before-after
created: 2026-11-29
---

# 20261129163317024 — Les liens de la maquette qui manquent entre les pages

**En clair.** Le contrôle final du 29 novembre a comparé onze pages à la maquette. Les blocs y sont, mais de
petits liens et boutons manquent : on ne peut pas passer d'une page à l'autre comme sur la maquette. On les
pose tous d'un coup.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Un bouton n'existe que si une commande de la
méthode aboutit. La maquette du PO est la référence d'écran : mêmes blocs, même ordre, mêmes formes.

## Contexte / Problème

Relevé page par page (rapport du contrôle final, 29 novembre) :

- **Une version** : les tuiles d'objectifs ne s'ouvrent pas ; le titre ne porte pas le nom de la version.
- **Loi** : pas de bouton « Annuaire de la méthode → » en haut à droite ; les règles ne sont pas triées ; le
  filtre « Paquet » est une liste déroulante, la maquette a des pastilles.
- **DoD** : pas de lien « Le paquet dod dans la Loi → ».
- **DoR** : pas de lien « voir → » après « Fiches prêtes » (la ligne d'en-tête qui compte les critères relève de
  [La page DoR montre le socle de la méthode et les ajouts du projet](done/20261129163317180_dor-son-socle-et-ses-ajouts.md)).
- **Vue d'ensemble** : le pied « Documentation » n'est pas un lien. La pastille « N décisions PO » de la carte
  « Dernière rétro » relève de
  [La pastille « décisions PO » dit la même chose partout](20261129175143477_pastille-decisions-po-une-seule-regle.md) :
  pas de doublon.
- **Un fichier Markdown** : pas de bouton retour vers la page d'où l'on vient.
- **Un agent** : pas de lien « Réglé dans Configuration » à côté de son niveau.
- **Une fiche** : la pastille de l'objectif n'est pas cliquable (traitée dans
  [La page d'une fiche rend son Markdown](done/20261129163317060_fiche-rend-son-markdown-et-ses-sections.md), point 4 : pas de doublon).

## Proposition

1. Poser chaque lien ou bouton de la liste, à la place et à la forme de la maquette.
2. Un lien mène à une page qui existe ; un compte affiché à côté d'un lien vient de la même source que la
   page ouverte.
3. Trier les règles de la Loi comme la maquette, et passer le filtre « Paquet » en pastilles. L'ordre exact se
   lit sur la page « Loi » du canevas de la maquette ; le dev le note dans « Notes / décisions » avant de coder.
4. Le pied « Documentation » : il ouvre la documentation que la méthode publie ; si elle n'en publie pas,
   il reste du texte et le dit.

## Critères d'acceptation

- [ ] Chaque lien de la liste est posé, et un test vérifie où il mène.
- [ ] Les tuiles d'objectifs d'une version ouvrent la page de l'objectif.
- [ ] La Loi est triée et son filtre « Paquet » est en pastilles ; le compte affiché suit le filtre.
- [ ] Aucun lien ne mène à une page vide ou absente.
- [ ] Capture avant / après jointe pour la page d'une version et pour la Loi.

## Comment vérifier

- vue Version : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Versions → une version → une tuile d'objectif
- vue Loi : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Loi
- `pnpm --dir products/cop1/packages/web exec vitest run`

## Notes / décisions

- 2026-11-29 — Contrôle « prête » (ezk-pm) : GO, mais c'est la plus grosse des idées (8 pages, une douzaine de gestes). À tirer APRÈS la ligne cliquable, la page DoR et la fiche sur le Markdown, qui touchent les mêmes vues. À couper en deux si elle déborde : (a) Loi, DoD, DoR, Vue d'ensemble ; (b) Version, Fichier Markdown, Agent.

- 2026-11-29 — Fiche née du contrôle final page par page (onze pages non touchées par le sprint 33).
