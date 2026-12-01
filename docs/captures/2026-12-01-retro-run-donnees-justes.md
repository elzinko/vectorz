---
type: retro
date: 2026-12-01
theme: "Run /goal « mission control dit vrai » : le portier a bloqué l'ouverture du sprint jusqu'au passage outre du PO, puis douze stories intégrées (sprint 105)"
scope: "Le run autonome du 2026-12-01 après-midi, mode auto : grooming et rangement du backlog en trois objectifs, sept stories construites en parallèle par des développeurs délégués, revues adverses. Rétro légère portée par le pilote seul (pas de round-robin d'agents) ; le PO tranche."
participants: [architecture, qualite, revue, dev, produit, po]
sprints: [mission-control-dit-vrai]
actions:
  - proposition: "Le portier distingue les alertes qui viennent d'autres sessions de celles qui viennent du run lui-même (ses propres branches de story, ses dossiers de développeurs), et une décision durable du PO sur un dossier précis (ex. le dossier Dependabot) s'écrit une fois dans la config du projet au lieu d'être redonnée à chaque run."
    kind: feature
    by: [produit, dev]
    status: ✅
    mesure: "sur les 5 prochains runs, 0 blocage du portier causé par les propres stories du run, et 0 passage outre redemandé pour un dossier déjà tranché"
    decision: "PO 2026-12-01 « Oui, les quatre » — fiche existante enrichie : features/20261128120000208_portier-retient-un-passage-outre.md (priorité inchangée)"
    date: 2026-12-01
  - proposition: "Un run ouvre le sprint AVANT de lancer le moindre développeur : construire d'abord fait que le portier voit ensuite les propres stories du run comme « en cours » et le bloque."
    kind: regle
    target: skill:ezk-product-build
    by: [produit, revue]
    status: ✅
    mesure: "sur les 5 prochains runs, 0 développeur lancé avant un start réussi"
    decision: "PO 2026-12-01 « Oui, les quatre » — règle development/ouvrir-le-sprint-avant-de-construire, liée à ezk-product-build (applies:) ; suivie par ezk-product-build, partout où il tourne"
    date: 2026-12-01
  - proposition: "Deux runs de la méthode ne construisent pas en même temps sur le même dépôt : leurs gates complètes se disputent la machine et des tests à vrais processus dépassent leur délai. Le second run attend, ou construit sur un autre objectif sans jouer la gate complète en parallèle."
    kind: regle
    target: projet
    by: [qualite, architecture]
    status: ✅
    mesure: "sur les 5 prochains runs, 0 gate rouge due à un délai dépassé sous la charge d'un autre run"
    decision: "PO 2026-12-01 « Oui, les quatre » — règle de projet .vectorz/rules/un-seul-run-construit-a-la-fois.md ; ce projet seulement"
    date: 2026-12-01
  - proposition: "Une instance de mission control lancée pour une capture ou une preuve est arrêtée dès la capture faite : chaque instance relance `ezk board show` (13 à 30 s) et aggrave les délais dépassés de toutes les autres."
    kind: regle
    target: projet
    by: [qualite]
    status: ✅
    mesure: "0 instance de mission control de preuve encore ouverte à la fin d'un run"
    decision: "PO 2026-12-01 « Oui, les quatre » — règle de projet .vectorz/rules/arreter-instance-de-preuve.md ; ce projet seulement"
    date: 2026-12-01
---

# Rétro du run « mission control dit vrai » — 2026-12-01

**En clair :** le run a rangé le backlog en trois objectifs et a construit sept stories, chacune
passée en revue adverse. Le portier a bloqué l'ouverture du sprint jusqu'au passage outre du PO ;
douze stories ont ensuite été intégrées (sprint 105). En chemin, le run a vu en direct deux pannes
graves de mission control : il lisait le dossier d'une autre session, et il affichait « 0 fiche »
quand la méthode tardait. Les deux sont corrigées. Le PO a accepté les quatre propositions.

## Le déroulé

- **Rangement.** Un objectif créé, « Mission control dit vrai » (`donnees-justes`), en tête de
  l'ordre de marche ; 24 fiches sans objectif rangées dans `donnees-justes`, `board` et `qualite` ;
  12 fiches groomées et passées prêtes. Les fiches parkées et bloquées n'ont pas été rouvertes.
- **Construction.** Sept stories construites par des développeurs délégués, chacun dans son dossier,
  rapatriées par patch sur une branche `feat/<id>-<slug>` par story.
- **Revues.** Une revue adverse par story ; un NO-GO (le correctif du dossier lu relançait git à
  chaque requête), corrigé puis GO.

## Les symptômes observés

- **Le portier bloque, et c'est juste.** À l'ouverture : un dossier Dependabot laissé depuis le
  25 novembre, et le dossier d'une autre session en train d'écrire l'Annuaire. Le passage outre est
  un geste du PO ; l'outil l'a refusé au pilote, à raison. Le PO l'avait déjà accordé le 28 novembre,
  mais « pour tout le run » d'une autre session : la décision ne se reporte pas.
- **Construire avant d'ouvrir le sprint se retourne contre le run.** Une heure plus tard, l'autre
  session avait livré ; mais le portier voyait désormais les propres stories du run comme « en
  cours ».
- **Deux runs en même temps sur le même dépôt.** La session « pilote » jouait sa gate complète
  pendant que ce run jouait les siennes : 48 processus `ezk` en même temps, des tests à vrais
  processus en délai dépassé, des gates rouges sans défaut de code (reproduit sur `main`).
- **Mission control mentait, deux fois, en direct.** (1) Lancé depuis un worktree, il lisait ce
  worktree : 2 fiches prêtes à l'écran pour 10 publiées. (2) Quand `ezk board show` dépassait 30 s, la
  page Fiches affichait « 0 affichées sur 0 » pour vectorz et muti. Les deux sont des stories GO.

## Les propositions (acceptées par le PO le 2026-12-01)

1. **Feature — le portier sépare « les autres » de « moi », et retient une décision durable.**
   Mesure : sur les 5 prochains runs, 0 blocage du portier causé par les propres stories du run, et
   0 passage outre redemandé pour un dossier déjà tranché.
2. **Règle (skill ezk-product-build) — ouvrir le sprint avant de construire.** Mesure : sur les 5
   prochains runs, 0 développeur lancé avant un `start` réussi.
3. **Règle (projet) — un seul run qui construit à la fois sur un dépôt.** Mesure : sur les 5
   prochains runs, 0 gate rouge due à un délai dépassé sous la charge d'un autre run.
4. **Règle (projet) — arrêter une instance de preuve dès la capture faite.** Mesure : 0 instance de
   mission control de preuve encore ouverte à la fin d'un run.

## Ce que ça veut dire pour toi

Tu as autorisé le passage outre du portier (« Oui, passe outre ») : les douze stories du run sont sur
la branche principale (sprint 105). Tu as accepté les quatre propositions (« Oui, les quatre ») :
- la 1 enrichit la fiche existante [Le portier retient un passage outre](../../features/20261128120000208_portier-retient-un-passage-outre.md) ;
- la 2 devient la règle `development/ouvrir-le-sprint-avant-de-construire`, suivie par ezk-product-build ;
- la 3 et la 4 deviennent deux règles de ce projet, dans `.vectorz/rules/`.
