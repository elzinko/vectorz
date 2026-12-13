# PLAN — séquence de travail (vectorz)

## En clair

Ce plan donne l'**ordre des milestones** à construire. Depuis le **2026-10-23**, on prépare par
**lot de fiches sur une même milestone** (champ `milestone:`), pas par lot de version : le numéro de
version est une **étiquette** posée à la construction, dans l'ordre, qui s'incrémente seule
([ADR-083](../products/mega-city/docs/adr/0083-version-etiquette-milestone-unite-de-preparation.md)).
La priorité (P0→P3) reste l'importance d'une fiche. Les fiches parkées (`milestone: parked`) et les
articles sont hors plan. Index (généré en local, non committé) : `BACKLOG.md`.

## 🧭 Ordre de marche du 2026-12-12 — les promesses de la méthode se mesurent

Décidé le 2026-12-12. Le PO a ratifié
l'[ADR-091](../docs/adr/ADR-091-les-promesses-de-la-methode-se-mesurent.md) et demandé de préparer les
fiches et de les prioriser pour les prochains sprints. Elles passent en tête, devant le reste de
l'ordre de marche du 2026-12-01. Elles relèvent de l'objectif « Les promesses de la méthode se
mesurent » (milestone `promesses-mesurees`). Les fiches d'écran attendaient leur planche dans la
maquette (`blocked: design`). Le PO a validé leurs planches le 2026-12-12 : la réserve est retirée.

**Ajusté le 2026-12-13 par le PO.** Deux fiches P1 entrent dans la tranche 1. Les verrous Dependabot
passent en tête : c'est un petit chore de sécurité, qui ferme 75 alertes sans toucher au code. Le bug
de `ezk now` suit la vue : il était prêt mais hors plan, donc jamais tiré, et il fausse ce que
mission control dit d'un sprint en cours.

**Tranche 1 — le mesureur, la cloche et la vue :**
- ~~`20261213110612324` — rafraîchir le verrou racine et retirer celui de mega-city : fermer les 75 alertes Dependabot · groom~~ — shipped
- ~~`20261212140709101` — une métrique se déclare, et sa sonde se prouve par un cas rouge · build~~ — shipped
- ~~`20261212140709207` — une promesse de rétro porte sa métrique, et le mesureur rend son verdict · build~~ — shipped
- ~~`20261212140709314` — la clôture de sprint lance le mesureur, et une promesse ratée sonne la cloche · build~~ — shipped
- ~~`20261212140709423` — mission control montre les promesses et les métriques en place · build (maquette validée le 2026-12-12)~~ — shipped
- `20261212140709528` — les pages Rétro et Règle montrent le verdict à côté de la mesure · build (maquette validée le 2026-12-12)
- `20261201130451017` — ezk now dit « sprint ouvert : non » en plein sprint : il ne lit pas le journal de la branche · build

**Tranche 2 — les sondes lisent le travail des agents :**
- `20261212140709636` — la sonde transcripts compte les commandes vraiment lancées par les agents · build
- `20261212140709747` — les sondes du travail de sprint, et la conversion des promesses restantes · build
- `20261212140709935` — un projet déclare ses métriques, et une métrique en compose d'autres · groom

**Tranche 3 — le juge agent et la reprise des règles :**
- `20261212140710047` — le juge agent rend un verdict cité et vérifié · groom
- `20261212140710153` — les mesures des règles deviennent des promesses · groom
- `20261212140710340` — l'empreinte d'une sonde est gelée à l'ouverture d'une promesse · groom

## 🧭 Ordre de marche du 2026-12-09 — Process et Règles d'abord

Décidé le 2026-12-09 par le PO : les trois fiches Process et Règles passent en tête, dans cet ordre,
un sprint chacune. Le même soir, le PO y ajoute l'archive hors du schéma, après le panneau d'étape :
les deux touchent le schéma Process, l'une après l'autre. Elles relèvent de l'objectif « Mission
control lisible » (milestone `board`). Elles passent devant l'ordre de marche du 2026-12-01 ci-dessous.

- ~~`20261209070145541` — Process : la vue d'ensemble montre un compte par phase, le détail au zoom · build~~ — shipped
- ~~`20261209070145678` — une seule page Règles réunit les règles en vigueur et le catalogue · build~~ — shipped
- ~~`20261209070145805` — le panneau d'une étape ouvre la page de ses agents et de ses règles · build~~ — shipped
- ~~`20261209202801520` — l'archive sort du schéma Process, elle reste listée dans l'Annuaire · build (ajoutée par le PO le 2026-12-09)~~ — shipped

## 🧭 Ordre de marche du 2026-12-01 — un outil qui dit vrai, lisible et simple

Décidé le 2026-12-01 par le run /goal du PO : « il faut vraiment que la méthode affiche des données
correctes sur mission control » ; prioriser vers « un outil lisible, compréhensible et simple ». Trois
objectifs, dans cet ordre. Ils passent devant l'ordre de marche du 2026-10-23 ci-dessous.

**1. Mission control dit vrai** (milestone `donnees-justes`, créé le 2026-12-01) :
- ~~`20261201120000303` — lancé depuis un worktree, mission control lit le dossier principal · build (écart vu en direct le 2026-12-01)~~ — shipped
- ~~`20261201120000304` — quand la méthode tarde, mission control garde les dernières fiches ou dit « indisponible » · build (panne vue en direct le 2026-12-01)~~ — shipped
- ~~`20261104204526516` — une commande vérifie que le serveur sert ce que la méthode publie · build~~ — shipped
- ~~`20261129191420785` — `ezk board show --json` sépare le titre d'une fiche livrée de sa référence · build~~ — shipped
- `20261128120000207` — un test commun vérifie les sorties `--json` au-delà de 64 Ko · build
- ~~`20261128120000209` — le compte rendu de sprint compte les intégrations locales · build~~ — shipped
- ~~`20261201102628614` — chaque sprint est daté par l'outil lui-même · build~~ — shipped
- `20261129191419679` — `ezk law show --json` dit loi globale, projet ou les deux · build
- ~~`20261129191418574` — `ezk retro captures --json` publie la mesure · build~~ — shipped
- `20261117141828101` — deux sessions sur un dépôt ouvrent chacune leur run · groom
- ~~`20261128120000206` — chaque donnée d'écran est reliée au champ publié qui la fournit · groom~~ — shipped
- `20261201120000301` — un test de navigateur relit les écrans · groom

**2. Mission control lisible** (milestone `board`) :
- ~~`20261201120000302` — l'Annuaire de la méthode se lit dans la page Process · build (demande du PO du 2026-12-01)~~ — shipped
- `20261114131612388` — l'émetteur nomme la session et dérive la clé de chantier · groom
- ~~`20261201101156298` — le verdict de revue se lit sans survol · build~~ — shipped
- `20261114131614612` — « parked » n'est plus un pseudo-objectif · groom
- `20261129171614949` — les pages compétence et agent montrent leur usage · groom

**3. La méthode tient debout** (milestone `qualite`) :
- ~~`20261128111349544` — le lint racine est rouge sur main · groom~~ — shipped
- `20261201102628432` — la commande ezk fait ce que ses skills promettent · groom
- ~~`20261128120000201` — la vérification refuse une fiche livrée sans critères · groom~~ — shipped
- `20261128120000203` — la gate rejoue les tests des lecteurs d'un contrat · groom
- `20261128120000204` — les leçons de revue sont gardées dans le projet · groom
- `20261201101157403` — garde-fou `--root` sur les commandes d'écriture · groom
- `20261129215402741` — le coût de `avancement` ne croît plus avec les branches · groom

Les fiches parkées (`milestone: parked`) et bloquées gardent leur place : décisions PO, non rouvertes.

## 🧭 Ordre de marche — par milestone (2026-10-23)

On construit **milestone par milestone**, dans cet ordre (c'est aussi l'ordre de tirage). Le numéro de
version se pose à la construction (étiquette). Détail :
[Préparer par milestone](../docs/plans/2026-10-23-preparer-par-milestone.md).

**Mission control lisible** (milestone `board`, en tête sur demande du PO du 2026-11-04 : un produit
fonctionnel et graphiquement compréhensible) :
- ~~`20261104090517494` — la vue Fiches montre les fiches parkées comme des idées · build (sprint 27)~~ — shipped
- ~~`20261104090517801` — la vue Process montre le workflow en schéma · build (sprint 27)~~ — shipped
- ~~`20261104090517904` — la Vue d'ensemble résume le dernier sprint et ses indicateurs · build (sprint 28)~~ — shipped
- ~~`20261104090518008` — `ezk recipes --json` publie le catalogue et les recettes d'un projet · build (sprint 28)~~ — shipped
- ~~`20261104090518109` — mission control montre les recettes de chaque projet · build (sprint 29)~~ — shipped
- ~~`20261104085959892` — `--review` se lit « revue du code » · groom (fiche demandée par le PO le 2026-11-04)~~ — split
- ~~`20261104095815710` — le contrat du run annonce l'arrêt de `--review` · build (sprint 30)~~ — shipped
- ~~`20261104095401066` — le compte rendu de sprint écrit « 0 tokens » quand il ne mesure pas · build (sprint 30, rétro 27-28)~~ — shipped
- ~~`20261104095815808` — renommer `--review` d'un nom qui dit le geste · groom (choix du nom)~~ — shipped
- ~~`20261104095412223` — deux tests à sous-process dépassent leur délai sous charge · groom (rétro 27-28)~~ — shipped
- ~~`20261110191135802` — la méthode émet ses étapes fines, validées par le compilateur · build (prête le 2026-11-11, en tête sur demande du PO du 2026-11-12 ; débloque le schéma Process zoomable `20261110185357446`)~~ — shipped
- ~~`20261110185357446` — le schéma Process zoomable : chaque projet voit le process de la méthode sur une carte qu'on approche · build (sprint du 2026-11-15, local 7c0f350f)~~ — shipped
- ~~`20261117223348250` — l'écran Process se lit de gauche à droite, avec ses boucles, et une étape s'ouvre dans un panneau · build (prête le 2026-11-19, en tête sur décision PO du 2026-11-19 : maquette B + panneau)~~ — shipped
- ~~`20261117223348335` — rattacher les règles aux étapes du process · build (prête le 2026-11-19, run autonome)~~ — shipped
- ~~`20261114131616818` — mission control range son menu par portée et parle compétence, agent, commande, module · build (prête le 2026-11-19, run autonome)~~ — shipped
- ~~`20261124111115865` — mission control a une page Objectifs et une page par objectif, comme la maquette · build (prête le 2026-11-24, en tête sur demande du PO du 2026-11-24 : construire la maquette)~~ — shipped
- ~~`20261124111115783` — mission control a une page Versions et une page par version, comme la maquette · build (prête le 2026-11-24, en tête sur demande du PO du 2026-11-24)~~ — shipped

**Correctifs de la passe scout du 2026-11-02** (hors milestone, en tête sur décision PO du 2026-11-02) :
- ~~`20261102100505427` — le lanceur refuse un port web déjà pris, au lieu d'annoncer un port faux · build~~ — shipped
- ~~`20261102100506285` — épingler pnpm 10.28.2 pour le poste, la CI et tout environnement neuf · build~~ — shipped
- ~~`20261102124307012` — le squash local épargne la branche neuve d'une autre session · build (vu au sprint 5, en tête sur décision PO du 2026-11-02)~~ — shipped
Suite de la passe scout, tirée par priorité au run autonome du 2026-11-03 (sprint 21, une même passe) :
- ~~`20261102100505774` — le board range une version « à clore » parmi les versions à venir · build~~ — shipped
- ~~`20261102100506119` — résoudre un blocage avec un corps invalide répond « introuvable » · build~~ — shipped
- ~~`20261102100505955` — changer le statut d'une proposition de règle répond « OK » sans rien faire · build~~ — shipped

Sprint 22, même passe scout, le lanceur de mission control :
- ~~`20261102100505596` — deux daemons du même dossier se partagent un seul fichier de pid · build~~ — shipped
- ~~`20261102124306840` — le lanceur accepte un port qui n'est pas un nombre · build~~ — shipped

Sprint 23, le portier de sprint (dernière fiche constructible sans le PO) :
- ~~`20261003011750433` — un `SPRINT.md` d'ancien format committé ne bloque plus `start` : la preuve · build~~ — shipped

Passe scout du 2026-11-03 au soir, brouillons retenus par `ezk-pm` en mode auto (B2 laissé au PO) :
- ~~`20261103191932064` — la vue Fiches ne montre jamais les fiches livrées · build (sprint 24)~~ — shipped
- ~~`20261103191932067` — un pouce refusé cache sa raison derrière la bannière d'ezk · build (sprint 24)~~ — shipped
- ~~`20261103191932070` — une fiche découpée est servie comme une idée · build (sprint 24)~~ — shipped
- ~~`20261103191932074` — la fenêtre d'une fiche affiche le Markdown brut · build (sprint 25)~~ — shipped
- ~~`20261103191932077` — un « 0 » coupé dépasse au bout de la barre « Entonnoir » · build (sprint 25)~~ — shipped
- ~~`20261103191932080` — les lignes de version promettent un clic qui ne fait rien · build (sprint 25)~~ — shipped

Seconde passe scout du 2026-11-03 (nuit), brouillons retenus par `ezk-pm` (B3, format de version, laissé au PO) :
- ~~`20261103203943915` — la vue Pilotage cite les fiches d'une session par leur seul id · build (sprint 26)~~ — shipped
- ~~`20261103203943912` — les listes à puces d'une fiche s'affichent en un seul paragraphe · build (sprint 26)~~ — shipped
- ~~`20261103203943909` — la fenêtre d'une fiche bloquée déborde à droite · build (sprint 26, après la précédente : même fichier)~~ — shipped

**Milestone `preparation` — « Préparer une milestone »** (compose en premier) :
- ~~`20261016114857813` — lire `depends:` (avertissement) + désambiguïser « en cours » · build~~ — shipped
- ~~`20261014200651962` — cycle de vie d'une version : préparer, figer (tag freeze) · build~~ — shipped
- ~~`20261015122120198` — groomer les fiches d'une milestone en une passe, avec rapport · build~~ — shipped
- ~~`20261018234206166` — `park` refuse une fiche non groomée · build~~ — shipped
- ~~`20261018234207272` — rapport de run : ratio parké/livré + couverture de groom · build~~ — shipped
- ~~`20261015125606808` — la version est un checkpoint du run (gates entrée/sortie) · groom~~ — shipped
- ~~`20261015213921103` — « prête » signale une réservation en prose (gate sur `blocked:`)~~ — shipped local (9e95dad8)
- ~~`20261027180541168` — les raisons de `blocked:` : un mot anglais, le contexte dans les Notes~~ — shipped local (e00cff22)
- ~~`20261016203544694` — ezk-sprint close ne se bloque jamais en worktree · groom~~ — shipped

**Milestone `board` — « Le board dit vrai »** :
- ~~`20261018121537582` — brancher le board web sur les vraies données · build~~ — split
- ~~`20261007135620590` — unifier les tableaux de bord en un seul (design par maquette) · groom~~ — split (document de design livré, retiré du plan le 2026-10-27)
- ~~`20261029112813308` — le contrat JSON de la méthode : `ezk board show --json` complet et versionné · build (prête le 2026-11-01, ADR-086)~~ — shipped
- ~~`20261031160441267` — le détail d'une fiche calculé par la méthode (`ezk backlog show <id> --json`) · groom~~ — shipped
- ~~`20261031160441412` — mission control lit le board de la méthode par `ezk` · groom (dépend des deux précédentes)~~ — shipped

Suite décidée le 2026-11-02 (run autonome délégué par le PO : « je te laisse proposer le chemin »).
Un sprint = deux fiches de la milestone, dans cet ordre, qui suit les dépendances :

- ~~`20261102165708468` — le daemon refuse les écritures venues d'un autre site · build (P1, sprint 1)~~ — shipped
- ~~`20261102104443762` — la vue d'ensemble compte les vrais sprints et rétros · groom (P1, sprint 1)~~ — shipped
- ~~`20261102123552181` — le pouce de revue se pose par une commande ezk · groom (sprint 2)~~ — shipped
- ~~`20261102151630248` — mission control pose le pouce par la commande · groom (sprint 2)~~ — shipped
- ~~`20261102123552182` — mission control montre le pilotage · groom (sprint 3)~~ — shipped
- ~~`20261102123552183` — mission control montre le process · groom (sprint 3)~~ — shipped
- ~~`20261102123552184` — mission control montre les cartes de la méthode · groom (sprint 4)~~ — shipped
- ~~`20260826222044335` — mission control montre la loi · groom (sprint 4)~~ — shipped
- ~~`20261031160441559` — un seul vocabulaire pour les boards · groom (sprint 5)~~ — shipped
- ~~`20261102123552185` — retirer la page web de la méthode · groom (sprint 5, dépend de tout le reste)~~ — shipped

Découpage du 2026-11-03 (run autonome) : la fiche des guides de l'ancien écran, trop grosse pour un
sprint, devient deux sœurs.

- ~~`20261103161632129` — Les messages affichés par le code de cop1 et de la méthode disent « mission control » · groom~~ — shipped
- `20261103161632234` — Rejouer ou retirer les guides de l'ancien écran de supervision, et leurs scripts · groom

**Milestone `exploration-app` — « Le carnet de tests »** (suite du carnet livré le 2026-11-02) :
- ~~`20261102182259505` — ezk-scout part du carnet pour choisir quoi tester · groom~~ — shipped
- ~~`20261102182259592` — tenir le carnet de tests de mission control · groom~~ — shipped
- `20261102182259680` — faire expirer une preuve quand le code change · groom
- `20261102183114656` — ezk-scout propose aussi des améliorations · groom

**Milestone `qualite` — « La méthode tient debout »** :
- ~~`20261102103553108` — chaque skill lit ses règles au démarrage · groom~~ — shipped
- ~~`20261101131505997` — la gate ne dépend ni de l'index généré ni du retard sur GitHub · groom~~ — shipped
- `20261101162826995` — le dossier de contrat porte le nom de la méthode · groom

**Milestone `observabilite`** :
- ~~`20261101131506082` — un compte rendu de sprint non daté le dit, sans faux zéro · groom~~ — shipped

**Milestone `carte` — « La carte dit vrai »** :
- ~~`20261015213921021` — aligner la carte de la méthode sur le code · build~~ — shipped
- ~~`20261015213921062` — recâbler les surfaces « in-progress » sur les branches · build~~ — shipped

**Milestone `recettes` — « Recettes & découvrabilité »** (rapatriée de muti, panel) :
- ~~`20261023120000001` — déclarer et rendre découvrables les outils/recettes d'un projet · groom~~ — shipped
- ~~`20261023120000002` — contrat de recette auto-déclarée + catalogue · groom~~ — shipped

**Plus tard (milestones amorcées)** : `exploration-app` (ex-« v0.23 »), `cockpit`, `qualite` (revue
design-system, release macOS, coût `sprint:report`), `observabilite` (jetons par mode — prête).

**Passe de tri du parké (88 fiches)** : les ressortir **milestone par milestone** depuis leur
`labels:` — le `park` a écrasé leur milestone d'origine par `parked`.

## 🎯 Product Goal — brouillon du 2026-08-23, à valider/réécrire par le PO

> **Une méthode LLM-native digne de confiance pour voir et piloter ses produits** :
> la carte dit vrai (compilée des fichiers), le backlog dit l'état réel, et chaque
> cérémonie a un responsable clair — humain ou agent.
> *(Premier Product Goal du dépôt — posé par le lot 1 du plan « trois étages » ;
> le Scrum Guide en fait l'engagement du Product Backlog.)*

> Décidé le **2026-07-26** (roadmap PO) ; **mis à jour 2026-07-30** (fiche 0064 —
> liste unique, ids nus, champ `product:`). Ceci est l'**ORDRE**, pas la priorité
> (la priorité `P0→P3` reste le *bucket d'importance* dans chaque fiche ; ici c'est
> *quoi d'abord*, vu les dépendances et la valeur visible).
> **NOW** = les prochaines N cartes (horizon court) — pas une encyclopédie du stock.
> Source de vérité du **statut** = le front-matter des fiches ; ce fichier est **curé**,
> jamais régénéré. Une seule liste : `features/` (produit = champ `product:`).
> Index généré en local (non committé) : `BACKLOG.md` · guide : [`README.md`](README.md).

## 🚂 Train de versions (décidé le 2026-09-23, recalé au tri du 2026-09-30, puis le 2026-10-02)

| Version | Nom | Contenu | Statut |
|---|---|---|---|
| **v0.1.0** | Le socle dit vrai | graphe compilé, verrou de statut, carte qui cite ses sources, un seul modèle de fiche, règle de clarté partout | ✅ livrée le 2026-10-01 |
| **v0.2.0** | On teste vite, en local | lanceur universel, ezk-scout, recette Android | ✅ livrée le 2026-10-01 |
| **v0.3.0** | Le backlog dit vrai + on range | ship sûr, versions dans le backlog, commande `ezk`, règles déployées, FAQ, recettes | ✅ livrée le 2026-10-01 |
| **v0.4.0** | La méthode se tient | cycle de vie sprint/session, run transparent, archive allégée, rétro v2, installation ailleurs, fabrique de skills | ✅ livrée le 2026-10-01 |
| **v0.5.0** | Le sprint au lot | le lot de stories choisi dans ezk-backlog, la fiche rangée avec son merge, product-build qui enchaîne les sprints | ✅ livrée le 2026-10-04 |
| **v0.6.0** | Le cockpit : voir où en est chaque projet | un tableau de bord pour tous les projets, les fiches posées sur le process | ✅ livrée (`v0.6.0`), 2026-10-07 |
| **v0.7.0** | Voir sous le capot | observabilité : voir ce qui s'est passé par version / sprint / fiche | ✅ livrée (local) |
| **v0.8.0** | Amélioration mesurée | système de règles composable : citer un bundle, prouver la divergence dev/reviewer, DoD/DoR en listes partagées | ✅ livrée (local) |
| **v0.9.0** | Ranger la maison (1er jet) | rationalisation : `docs/` redevient de la doc, config cop1 chez son produit, `CLAUDE.md` proxy vers la loi | ✅ livrée (local) |
| **v0.10.0** | Portabilité multi-IDE | une source de règles → `.claude/` + `.cursor/` + `AGENTS.md`, la CLI comme moteur portable | ✅ livrée (`v0.10.0`) |
| **v0.11.0** | La qualité tient | passe qualité avant de versionner (release-gate), dépendances à jour, gate locale unique, critères prouvés | ✅ livrée (`v0.11.0`) |
| **v0.12.0** | Le flux local sans friction | les outils `ezk` marchent depuis un projet hôte, `github: false` respecté de bout en bout | ✅ livrée (`v0.12.0`) |
| **v0.13.0** | La transaction ship, d'un bloc | ship/backlog/PLAN et réconciliation worktree cohérents | ✅ livrée (local) |
| **v0.14.0** | Les portiers robustes | archive, journal de sprint et worktree : des gardes fiables | ✅ livrée (local) |
| **v0.15.0** | Voir les runs | observabilité des runs : éligibilité, multi-versions, inventaire | ✅ livrée (local) |
| **v0.16.0** | Ranger la maison (2e jet) | `scrum/` sous revue, nettoyage cockpit, discipline de grooming | ✅ livrée (local) |
| **v0.17.0** | Le board unifié (cop1) | un seul tableau de bord : runs → moments → fiches (ADR-074) | ✅ livrée (local) |
| **v0.18.0** | Superviser plusieurs LLM | run ≠ session, journal par worktree, chronologie 3 niveaux (ADR-079) | ✅ livrée (local) |
| **v0.19 → v0.22** | Gate, CLI, flux, backlog | lots amincis : l'essentiel livré, 16 fiches renvoyées au backlog (parkées) | ✅ livrées (local, thin) |
| **« v0.23 »** | L'app se cartographie | milestone `exploration-app` : index des routes + explorateur de features | 🔵 en cours |
| **« v0.24 »** | Le board sur vraies données | milestone `board` : brancher le board sur le read-model réel | 🔵 en cours (1 prête) |
| **v1.0.0** | Ouvrable aux autres | multi-client, distribution, articles | ⏸️ « ne pas publier » (PO) |

> **2026-10-23 — le train devient un historique.** Les numéros de version sont des **étiquettes déjà
> posées** : v0.1 → v0.22 sont livrées. La préparation se fait désormais **par milestone** (voir
> « Ordre de marche » ci-dessus) ; le numéro se pose à la construction. Les sections détaillées
> ci-dessous (①→⑳) sont l'**historique** des lots livrés, gardées pour la trace.

## ▶️ Séquence — décidée le 2026-09-30 (tri, mode auto)

### ① v0.1.0 — le socle dit vrai
- ~~`20260821204737357` — compiler la méthode en un seul graphe que tout le monde lit · en cours · `build`~~ — shipped #265
- ~~`20260823121712652` — valider les statuts des fiches par un schéma (fin des fautes de frappe) · en cours · `build`~~ — shipped #267
- ~~`20260824111001836` — appliquer la règle de clarté à tout ce que la méthode produit · `build`~~ — shipped #273
- ~~`20260821163346493` — chaque élément de la carte montre le fichier d'où il vient · `build`~~ — shipped #269
- ~~`20260821163346490` — corriger la fausse « chaîne de montage » en haut de la carte · `build`~~ — shipped #271
- ~~`20260918114726706` — une seule source pour le modèle de fiche (3 copies divergent aujourd'hui) · `build`~~ — shipped #268
- ~~`20260922160651394` — mettre le code en conformité avec les règles de dev récentes · `build`~~ — shipped #270

### ② v0.2.0 — tester vite en local (en parallèle, en autonomie)
- ~~`20260910165637000` — ezk-scout : chasser les bugs en tâche de fond, sans corriger · prête · `build`~~ — shipped #266
- ~~`20260917162000501` — une commande pour lancer l'app de n'importe quelle branche ou worktree · `groom` → `build`~~ — shipped #274
- ~~`20260906135450000` — recette : lancer l'émulateur Android pour tester sur mobile · `build`~~ — shipped #276

### ③ Les deux P0 qui font mal (juste après le socle)
- ~~`20260830194601233` — livrer une fiche sans casser les liens ni les vues (ship sûr) · `build`~~ — shipped #282
- ~~`20260830194601376` — décider quelles vues générées ne plus committer (fin des conflits) · `build`~~ — shipped #279
- ~~`20260930123438875` — séparer clairement fiche, sprint et session (ezk-sprint start/close) · `groom` → `build`~~ — shipped #275

### ④ v0.3.0 — le backlog dit vrai + on range
- ~~`20260824204751403` — découper le backlog en versions et vérifier la cohérence d'un lot · `build`~~ — shipped #286
- ~~`20260903134906920` — une seule commande `ezk` pour tout lancer · `build`~~ — shipped #281
- ~~`20260903134909124` — déployer vraiment les règles chez les agents (aujourd'hui : zéro) · `build`~~ — shipped #284
- ~~`20260824122629925` — une FAQ « comment faire » pour tes questions récurrentes · `build`~~ — shipped #278
- ~~`20260825160456259` — à la fin d'une commande, proposer les 1 à 3 commandes suivantes · `build`~~ — shipped #280
- ~~`20260825182327490` — un modèle standard pour tout texte destiné à un humain · `build`~~ — shipped #283
- ~~`20260825202444647` — ezk-codex répond et ferme tous les fils de revue traités · `build`~~ — shipped #288
- ~~`20260826072532622` — valider fiches et carte depuis le tableau de bord (👍/👎 enregistré) · `build`~~ — shipped #287
- ~~`20260910231201744` — appliquer pour de vrai les fusions et découpages de fiches proposés · `build`~~ — shipped #292
- ~~`20260917123943914` — montrer sur la carte les scripts et commandes de la méthode · `build`~~ — shipped #293
- ~~`20260917143616286` — recette : vendre une app avec Lemon Squeezy et une licence Pro · `build`~~ — shipped #289
- ~~`20260904091853974` — tenir un journal des galères résolues, pendant le dev · `build`~~ — shipped #290
- ~~`20260824141336516` — recette : mettre en place la CI d'un projet type muti · `build`~~ — shipped #291

### ⑤ v0.4.0 — la méthode se tient
- ~~`20260906122942607` — run autonome transparent : ce qu'il va faire, puis ce qu'il a fait · `build`~~ — shipped #312
- ~~`20260904091853948` — ezk-archive plus léger et plus juste (voie rapide, bon compte, survit au cloud) · `build`~~ — shipped #311
- ~~`0080` — chaque rétro laisse un compte rendu clair et des propositions ciblées · `build`~~ — shipped #310
- ~~`20260905134937885` — mesurer si la revue locale peut remplacer Codex (et sortir la PR du chemin) · `build`~~ — shipped #308
- ~~`20260826173221323` — pouvoir pointer les vues sur un autre projet (muti, samplerz) · `build`~~ — shipped #299
- ~~`20260910152227744` — des règles propres à un projet (ex. « samplerz en hexagonal ») · `build`~~ — shipped #303
- ~~`20260813095351680` — rendre l'installation des skills robuste (3 défauts de lawgiver) · `build`~~ — shipped #304
- ~~`20260816151112162` — installer les slash-commands comme les skills · `build`~~ — shipped #305
- ~~`20260812104022246` — composer des consignes réutilisables dans les skills · `build`~~ — shipped #298
- ~~`0066` — tester un skill pour de vrai avant de le merger · `build`~~ — shipped #302
- ~~`20260920213500176` — réduire le coût d'un sprint qui ne fait qu'éditer un skill (~330k jetons) · `build`~~ — shipped #300
- ~~`20260830114318159` — créer un skill en passant par une fiche du backlog · `build`~~ — shipped #301
- ~~`20260815080414006` — critères de « prête » (DoR) adaptables par projet · `build`~~ — shipped #307
- ~~`20260825161522791` — un grooming guidé : l'agent propose des améliorations, tu choisis · `build`~~ — shipped #309
- ~~`20260930123438875` — séparer clairement fiche, sprint et session · `groom` → `build` — déjà planifiée en ③ (P0 juste après le socle), elle appartient aussi au lot v0.4.0~~ — shipped #275

### ⑥ v0.5.0 — le sprint au lot (P0)
- ~~`20260930194219046` — ezk-backlog choisit et fige le lot du sprint, que `start --lot` consomme · `build`~~ — shipped #324
- ~~`20260930194219068` — ezk-product-build enchaîne les sprints, un checkpoint entre deux incréments · `groom` → `build`~~ — shipped #325
- ~~`20261002114435782` — la fiche d'une story arrive en done avec son merge, quel que soit le canal : ship avant merge, décidé mais jamais construit · prête le 2026-10-02 · `build`~~ — shipped #333
- ~~`20261002155911250` — le portier d'ezk-archive compare à origin/main à la clôture (le squash est déjà reconnu) · P1, issue de la rétro muti (#331) · prête le 2026-10-03 · `build`~~ — shipped #345
- ~~`20261002155911257` — les skills ezk retrouvent mega-city depuis un projet hôte, en passant par `ezk --root` · P1, issue de la rétro muti (#331) · prête le 2026-10-03 · `build`~~ — shipped #343
- ~~`20261003072823731` — sans `--root`, `ezk backlog ship` et `regen` visent le dépôt du dossier où on tape la commande · P2, complète la précédente (décision PO du 2026-10-03) · prête le 2026-10-03 · `build`~~ — shipped #344
- ~~`20261003200945204` — le mode local de la méthode marche depuis un projet hôte, sans contournement (4 défauts trouvés au test sur cop1-cobaye) · P0, décision PO du 2026-10-03 · prête le 2026-10-03 · `build`~~ — shipped
- ~~`20261004074008211` — le merge local ne supprime jamais main, et dit chaque branche qu'il supprime · P0, décision PO du 2026-10-04 · prête le 2026-10-04 · `build`~~ — shipped
- ~~`20261003105820077` — la note de passation et le carnet de rétro survivent à la suppression d'un worktree de l'app · P1, issue de la rétro muti du 2026-10-03 (#340) · prête le 2026-10-03 · `build`~~ — shipped
> Sortie de la v0.5.0 le 2026-10-03 : la fiche « regrouper les artefacts de méthode hors de docs/ » (P2, hors thème, décisions lourdes). Elle reste au jalon rationalisation, sans version.

### ⑦ v0.6.0 — le cockpit : voir où en est chaque projet (décidé le 2026-10-02)
> Le tableau de bord d'abord : son ADR dit dans quelle page vivra la vue du process.
- ~~`20260904080827072` — un seul tableau de bord pour tous tes projets : choisir le projet, voir sa config · prête le 2026-10-03 · `build`~~ — split
- ~~`20261004192802828` — cockpit, socle : l'ADR, `ezk config show` lisible depuis un autre projet, un seul registre · découpé le 2026-10-04 (décision PO) · prête le 2026-10-04 · `build`~~ — shipped
- ~~`20261004192802897` — cockpit : le menu des projets et les fiches du projet choisi, pouces dans le bon projet · découpé le 2026-10-04 · prête le 2026-10-04 · `build`~~ — shipped
- ~~`20261004192802964` — cockpit : la page « config » du projet choisi, en sections · découpé le 2026-10-04 · prête le 2026-10-04 · `build`~~ — shipped
- ~~`20261003011750521` — les portiers d'ezk-sprint et d'ezk-archive laissent tranquilles les copies de réserve propres · P1 depuis la rétro du run cockpit (2026-10-04) · `groom` → `build`~~ — shipped
- ~~`20261005100026946` — la clôture de session committe l'archive qu'elle écrit · P1, décision PO du 2026-10-05 · `groom` → `build`~~ — shipped
> **Triage du 2026-10-07** : le cockpit est **livré** (les 5 fiches ci-dessus + le split). Sa queue
> était mal étiquetée, re-rangée hors v0.6.0 :
> `20261002115451315` (voir fiches sur le process) et `20261005100027029` (compte rendu de sprint) →
> **v0.7.0** (observabilité) · `20261002205205417` (modèle/effort des agents) → **parked** (décalée) ·
> `20261003105820099` (ménage archive auto) + 4 autres correctifs de méthode → **sans version**
> (dispo, futur lot hygiène). v0.6.0 est **à clore** : `ezk backlog version close v0.6.0 --tag` + push de l'étiquette.

### ⑧ v0.7.0 — voir sous le capot (socle d'abord — décidé le 2026-10-07)
> La clé de voûte (le contrat du bus / catalogue des moments) et le socle « runs » sont livrés ; reste le garde-fou de séquence (P0, décidé le 2026-10-10), le compte rendu de sprint et ce que la rétro/l'archive en lisent ; l'**interface** attend la maquette. **Réaligné le 2026-10-10.**
- ~~`20261010215345931` — le tirage reste dans la version en cours (garde-fou de séquence) · P0 · **ready** → `build` (groomée 2026-10-11, ADR-0070)~~ — shipped (local v0.7)
- ~~`20261008072305169` — au close, le sprint écrit et committe son compte rendu · P1 · **ready** → `build`~~ — shipped
- ~~`20261008072306360` — la rétro et l'archive lisent les comptes rendus de sprint · P1 · `idea` → `groom`~~ — shipped
> Parkées hors séquence le 2026-10-11 (ne figurent plus dans le plan, pour ne pas fausser `plan-head`) :
> la recopie GitHub du local — issues, PR, labels, versions — (plugin GitHub non autorisé + dépend de 0170),
> et la refonte de la vue de supervision du Moniteur (maquette PO requise). Leur statut vit dans les fiches.
- ~~`20261004101755756` — écrire le contrat du bus : le catalogue des moments de la méthode · P1 · `build`~~ — shipped local (2e395663)
- ~~`20261002133125444` — fermer un run de supervision ne doit fermer que le sien · P2 · `build`~~ — shipped local
- ~~`20261003201035260` — les récits de session reviennent sur main (historique des runs figé au 30 août) · P2 · `build`~~ — shipped local
- ~~`20261002115451315` — voir les fiches posées sur le process, avec leur session~~ — shipped local (bc8a0316) ; livrée avec version, filtres et le fix détail cross-projet (fiche 20261010100030780)
- ~~`20261005100027029` — chaque sprint laisse un compte rendu committé, lu par la rétro · `idea` → `groom`~~ — split
> Hors lot socle, après maquette / décision PO : les hooks d'émission (`0077`, optionnel).

### ⑨ v0.8.0 — amélioration mesurée : système de règles composable (décidé le 2026-10-08, réaligné le 2026-10-09)
> Le système de règles devient composable : citer un bundle (la brique) et prouver la divergence dev/reviewer (spike), puis la DoD/DoR en listes partagées, puis la vue de projection. Avis ezk-architect / ezk-pm / product-brainstorming intégrés.
- ~~`20261008154803440` — un consommateur (agent/skill) peut citer un bundle · P0 · **ready** → `build` ; amende ADR-0040 (double-write sorti en Suite)~~ — shipped local (58357fb6)
- ~~`20261008183238365` — spike : dev et reviewer divergent-ils vraiment ? · P0 · **ready** → `build` ; conditionne F2~~ — shipped local (constat 2026-10-10 : divergence PROUVÉE → F2 à tirer)
- ~~`20261008154804532` — DoD/DoR en listes de règles/bundles (contrat partagé) · P0 · `idea` → `groom` ; conditionnée au spike + dépend de F1~~ — shipped local (c44c236f ; ADR-0071, DoD = bundle `dod`)
- `20261008154805639` — vue de projection par projet (agent + ses règles) · P2 · `idea` → différée (déclencheur F1/F2)

### ⑩ v0.9.0 — ranger la maison (rationalisation)
> Rationalisation de la surface : fichiers (docs/, scrum/, config cop1, CLAUDE.md proxy) et CLI. Lot **entièrement prêt** (8 fiches ready) — complété au réalignement du 2026-10-10 ; à tirer après la v0.7 puis la v0.8.
- ~~`20261009104436287` — `next` nu montre la suite (pas la liste) ; `plan-head` démoté · P1~~ — parkée, sortie de v0.9 (prémisse périmée : pas de verbe `next`/`list` au CLI, migré vers `plan-head`/`plan-lot` ; résidu = décision nommage PO ; run 2026-10-11)
- ~~`20261001192624192` — chemins des artefacts de méthode configurables (`scrum:`) — la fondation · P2 · **ready** → `build`~~ — shipped
- ~~`20261007154842506` — brancher skills/scripts/bins sur le résolveur de chemins · P2 · **ready** → `build`~~ — shipped
- ~~`20261007154842643` — basculer vectorz vers `scrum/` (git mv des 5 dossiers) · P2~~ — parkée, sortie de v0.9 (déménagement à l'échelle du dépôt : 168 .md + loi compilée ; à faire sous revue, pas en run autonome ; run 2026-10-11)
- ~~`20261007154842780` — nettoyer `docs/` : supprimer `archive/`, requalifier `e2e/` · P2 · **ready** → `build`~~ — shipped
- ~~`20261007154842917` — note de migration `scrum/` + bascule d'un consommateur (muti) · P2~~ — parkée, sortie de v0.9 (dépend de la bascule `scrum/` parquée ; run 2026-10-11)
- ~~`20261007115128214` — descendre `cop1.config.example.yaml` vers `products/cop1/` · P2 · **ready** → `build`~~ — shipped
- ~~`20261007115129448` — `CLAUDE.md` = simple proxy vers la loi, bindée par projet · P2 · **ready** → `build`~~ — shipped

### ⑪ v0.10.0 — portabilité multi-IDE (ajouté au plan le 2026-10-10)
> Une source de règles → plusieurs IDE (`.claude/`, `.cursor/`, `AGENTS.md`), la CLI comme moteur portable. Était absent du plan alors que les fiches existaient déjà.
- ~~`20261007151859470` — générateur multi-IDE : une source → `.claude/` + `.cursor/` + `AGENTS.md`, CLI moteur · P1 · **ready** → `build`~~ — shipped
- ~~`20261010091118580` — boussole de session : une commande qui dit quoi faire maintenant · P2 · **ready** → `build`~~ — shipped local (ADR-0072, `ezk now`)
- ~~`20261007151859473` — amorçage brownfield : extraire les règles d'un projet existant → bundles · P2 · **ready** (groomée 2026-10-11 : étendre `ezk-scout`) → `build`~~ — shipped

### ⑫ v0.11.0 — la qualité tient (train rouvert le 2026-10-11)
> Ouvre après le grooming de la P0 (forme retenue : un skill `ezk-release` dédié). La sécurité d'abord (cheap, indépendante).
- ~~`20261004175528673` — corriger les 20 dépendances vulnérables (vitest 4) · P1 · `groom`~~ — shipped
- ~~`20260922175954296` — release-gate : passe qualité avant de versionner (skill `ezk-release`) · P0 · `groom`~~ — shipped
- ~~`20261002230039555` — une seule commande « gate » rejoue la validation locale · P1 · `groom`~~ — shipped
- ~~`20261003075821760` — le relecteur coche les critères, pas le constructeur · P1 · `build`~~ — shipped
> **Deux fiches reportées hors v0.11** (repassées en `idea`, run autonome 2026-10-13), donc retirées de ce lot : « la gate attrape forme/confinement » (critères 1-2 couverts par le correctif `regen --root`, critère 3 = spike « garde de confinement sans test ») et « le lint couvre mega-city » (396 erreurs, résorption massive ou baseline à trancher). Elles vivent dans le backlog, sans version.
- ~~`20261011091552583` — regen n'écrit plus un titre cassé avec `--root` · P2 · `groom`~~ — shipped
- ~~`20261002230039755` — la revue locale rejoue les scripts bash sur entrées hostiles · P2 · `groom`~~ — shipped- ~~`20261011142027748` — `ezk adr new` : prochain id d'ADR libre des deux dossiers · P2 · `groom`~~ — shipped

### ⑬ v0.12.0 — le flux local sans friction
> Les commandes `ezk` doivent travailler depuis un projet hôte, et `github: false` tenir de bout en bout.
- ~~`20261004083344960` — les outils de la méthode marchent depuis un projet hôte · P1 · `groom`~~ — split en ↓
- ~~`20261013073300242` — les commandes ezk de lecture visent le projet hôte · P1 · `build` (ready)~~ — shipped
- ~~`20261013073300256` — les commandes ezk qui écrivent visent le bon dépôt hôte · P1 · `build` (ready)~~ — shipped
- ~~`20261003201034897` — `ezk` dit quand le dossier principal est en retard · P1 · `groom`~~ — shipped
- ~~`20261004083838593` — un seul guichet GitHub (`github: false` respecté) · P2 · `groom`~~ — split en ↓
- ~~`20261013074251752` — le guichet `ezk forge` : une commande, trois états · P2 · `build` (ready)~~ — shipped
- ~~`20261013074251767` — ezk-archive et reconcile passent par le guichet + cliquet · P2 · `build` (ready)~~ — shipped
- ~~`20261004083838687` — sans PR, intégrer par avance rapide · P2 · `build` (ready)~~ — shipped
- ~~`20261011113632532` — `ezk run context/report` visent le projet construit + flux local · P2 · `groom`~~ — shipped
- ~~`20261002230039863` — le rapport de sprint retrouve sa trace de supervision · P3 · `build` (ready)~~ — shipped
- ~~`20261011091556212` — banc jetable E2E du flux local (sans GitHub) · P3 · `groom`~~ — shipped

### ⑭ v0.13.0 — la transaction ship, d'un bloc
> Toute la surface ship/backlog/PLAN et la réconciliation worktree dans une seule version (évite de rééditer deux fois le même point d'entrée). **Groomée 2026-10-13 : tout ready.**
- ~~`20261010114132970` — réconcilier le worktree après un ship local · P1 · `build` (ready)~~ — shipped
- ~~`20261002231845120` — `BACKLOG.md` ne fait plus conflit entre deux PR · P1 · `build` (ready)~~ — shipped
- ~~`20261004211037977` — ship dit ce qu'il touche + lit/barre `PLAN.md` · P2 · `build` (ready)~~ — shipped
- ~~`20261002230039650` — poser le commit ship une seule fois · P2 · `build` (ready)~~ — shipped
- ~~`20261002205428200` — la garde de ship lit la vraie branche de la PR · P2 · `build` (ready)~~ — shipped
> Différée en panel (parkée, hors v0.13) : « une PR ne range que sa fiche » (`20261004083345055`) — renverse les fiches 4/5 livrées + révise l'ADR-0049 §2. Détail : `docs/sprints/2026-10-13-v013-transaction-ship.md`.
- ~~`20261002133125418` — `plan-head` respecte `blocked:` (+ raisons typées) · P2 · `groom`~~ — split en ↓
- ~~`20261013131632277` — la tête du plan respecte le drapeau bloquée · P2 · `build` (ready)~~ — shipped
- ~~`20261013131632484` — raisons typées pour le drapeau bloquée · P2 · `build` (ready)~~ — shipped

### ⑮ v0.14.0 — les portiers robustes
> Archive, journal de sprint et worktree : des gardes qui ne crient plus au loup. **Groomée 2026-10-13 : tout ready.**
- ~~`20261004181110201` — le journal de sprint se range par branche, hors du worktree · P1 · `build` (ready)~~ — shipped
- ~~`20261010213746514` — le portier distingue un worktree vivant d'un abandonné · P2 · `build` (ready)~~ — superseded
- ~~`20261011111526693` — `lawgiver bind` gère un `.git` fichier (worktree) · P2 · `build` (ready)~~ — shipped
- ~~`20261002155911264` — `ezk-archive` reprend proprement un run interrompu · P2 · `build` (ready)~~ — shipped
- ~~`20261003201035168` — le portier `ezk-archive` juge contre `origin/main` · P2 · `build` (ready)~~ — shipped
- ~~`20261003105820099` — le ménage `ezk-archive` en mode auto (spike-correctif) · P3 · `build` (ready)~~ — shipped

### ⑯ v0.15.0 — voir les runs (observabilité)
> Le run autonome sait s'arrêter à la bonne borne, et on voit après coup ce qui a tourné. Le release-gate (v0.11) est un prérequis de l'auto-tag multi-versions. **Groomée 2026-10-13 : tout ready.**
- ~~`20261011091553794` — le run autonome filtre l'éligibilité + borne de version · P2 · `build` (ready)~~ — shipped
- ~~`20261011103839682` — `ezk-product-build` enchaîne plusieurs versions (rétro + tag) · P2 · `groom`~~ — split en ↓
- ~~`20261013131852375` — ezk-product-build enchaîne plusieurs versions (POC boucle) · P2 · `build` (ready)~~ — shipped
- ~~`20261013131852581` — auto-tag/close local en opt-in (+ ADR) · P2 · `build` (ready)~~ — shipped
- ~~`20261013131852779` — l'auto-groom sort une fiche hors version · P2 · `build` (ready)~~ — shipped
- ~~`20261010114133220` — `registry-add` préserve l'en-tête du registre · P2 · `build` (ready)~~ — shipped
- ~~`20260906142654370` — cop1 affiche les itérations lancées · P2 · `build` (ready)~~ — shipped

### ⑰ v0.16.0 — ranger la maison (2e jet)
> Livré en run autonome 2026-10-14 : nettoyage cockpit, discipline de grooming, « en cours » déduit des branches (+ADR-0077), lentille étiquette≠comportement, garde-fous de test. La **décision ADR** (où vivent les ADR) a été tranchée en séance → ADR-078. **Parkées hors v0.16 le 2026-10-15** (réveil au grooming) : le déménagement `scrum/` (`20261007154842643` + `20261007154842917` — sous revue, pas en run autonome) et le tri des sorties de rétro (`20261002155911271` — grooming + panel adverse).
- ~~`20261011142027875` — où vivent les ADR : deux dossiers + règle de routage · P2 · `build` → ADR-078~~ — shipped
- ~~`20261010114133345` — le cockpit ne liste plus le projet deux fois · P2 · `build` (ready)~~ — shipped
- ~~`20261010114133469` — un ajout de comportement en cours de sprint = story · P2 · `build` (ready)~~ — shipped
- ~~`20261002130235353` — « en cours » se déduit des branches · P2 · `groom`~~ — split en ↓
- ~~`20261013131852984` — « en cours » se déduit des branches (portier + vue) · P2 · `build` (ready)~~ — shipped
- ~~`20261013131853182` — trancher le sort de la valeur `in-progress` (ADR court) · P2 · `build` (ready)~~ — shipped
- ~~`20261010235329987` — étiquette ≠ comportement quand on touche les règles d'un agent · P2 · `build` (ready)~~ — shipped
- ~~`20261003201035080` — un contrôle refuse une section en double dans un skill · P2 · `build` (ready)~~ — shipped

### ⑱ v0.17.0 — le board unifié (cop1, après le socle)
> Un seul tableau de bord, conçu par maquette (v17) et validé par le PO le 2026-10-12. Design de référence : fiche `20261007135620590` ; décision : `ADR-074` ; maquette : `docs/maquettes/board-ezk-dashboard.html`. Tranches sœurs (milestone `board`) : 7 vues + 3 tranches du moteur de config (découpé de `20261002205205417` le 2026-10-13). À séquencer APRÈS le socle (catalogue des moments livré ; métriques tokens `0052`/`0055`). **Groomée 2026-10-13 : tout ready.**
- ~~`20261012231419185` — coque + vue d'ensemble · P1 · `build` (ready)~~ — shipped
- ~~`20261012231419211` — activité par run → moments → fiches + modale fiche · P1 · `build` (ready)~~ — shipped
- ~~`20261012231419198` — les deux pipelines : cadrage et développement · P2 · `build` (ready)~~ — shipped
- ~~`20261012231419224` — vue Fiches : filtre par catégorie de version · P2 · `build` (ready)~~ — shipped
- ~~`20261012231419237` — chronologie condensée · P2 · `build` (ready)~~ — shipped
- ~~`20261012231419250` — config projet (lancement/qualité/intégration) + modèle résolu · P2 · `build` (ready)~~ — shipped
- ~~`20261012231419263` — assistant d'ajout de projet · P2 · `build` (ready)~~ — shipped
- ~~`20261002205205417` — config modèle & effort (moteur + mapping outil) · P1 · `découper`~~ — split en ↓
- ~~`20261013132218242` — config modèles : schéma à deux portées + résolveur pur · P1 · `build` (ready)~~ — shipped
- ~~`20261013132218451` — config modèles : pointeurs au bind + commande `ezk config` · P1 · `build` (ready)~~ — shipped
- ~~`20261013132218656` — board : page ⚙ config outil (mapping) + route gardée · P2 · `build` (ready)~~ — shipped

### ⑲ v0.18.0 — superviser plusieurs LLM (multi-sessions, conçu + ratifié en panel)
> Run (chantier) ≠ session (ouvrier) : un journal par worktree, reconstruit par chantier, chronologie à 3 niveaux, accueil « Tous les projets ». Conçu par maquette (8 cas) et **ratifié en panel adverse** (`ADR-079`, modèle B) le 2026-10-14 ; design de référence `20261014122044421` livré (maquette + ADR-079). Affine le board v0.17 ; ses écrans (activité, chronologie) se construisent **sans graver « run = session »** pour étendre au lieu de réécrire. Ordre = dépendances : l'émetteur pose l'identité, le read-model et la découverte l'exploitent, l'écran vient après. **Les 7 tranches sont prêtes — groomées + gate DoR le 2026-10-15 ; prochaine version à construire.**
- ~~`20261015133600298` — émetteur T1 : contrat @0.2 + journal par worktree · P1 · `build`~~ — shipped
- ~~`20261015133600314` — émetteur T2 : identité de session · P1 · `build`~~ — shipped
- ~~`20261015133600328` — émetteur T3 : clé de chantier · P1 · `build`~~ — shipped
- ~~`20261015082118353` — board : read-model chantier → sessions → évènements · P1 · `build`~~ — shipped
- ~~`20261015082118368` — board : découverte worktrees + watch dynamique · P1 · `build`~~ — shipped
- ~~`20261015082118382` — board : chronologie 3 niveaux + accueil « Tous les projets » · P2 · `build`~~ — shipped
- ~~`20261015082118397` — rattachement : étape d'accueil de session · P2 · `build`~~ — shipped

### ⑳ v0.19.0 — la gate ne laisse plus rien passer (proposée le 2026-10-14, à valider)
> Les trous de qualité que la revue a dû rattraper deviennent mécaniques. **Gardée en v0.19 lors de la rotation du 2026-10-17 : elle paye tôt, chaque version qui suit se livre plus propre.**
- ~~`20261011091555006` — la gate attrape forme des vues + confinement · P2~~ — parké hors version (à-découper : critère 3 = spike, hors passe lean)
- ~~`20261001133500750` — le lint couvre le code de mega-city · P2~~ — parké hors version (différée-PO : 396 erreurs + CI off sous github:false)
- ~~`20261013013553044` — ship/close committe les recals de liens hors `features/` · P2 · `groom`~~ — shipped
- ~~`20260816194833618` — santé des dépendances : audit local + place dans le process · P2~~ — parké hors version (à-découper : arbitrage de périmètre non tranché)
- ~~`20261013131625101` — helper `commit-doc-via-worktree` partagé en install copie · P2 · `groom`~~ — shipped

### ㉑ v0.20.0 — la CLI se tient (proposée le 2026-10-14, à valider)
> DX de la ligne de commande, le plus rentable au quotidien. Le brainstorm DSL vient EN PREMIER : il peut recadrer les autres. Fiches encore `idea` → chacune passe par `groom` puis `ready` avant d'être tirable.
- ~~`20261010153046143` — brainstorm : la CLI est-elle un DSL cohérent (ezk / mc, toute la surface) · P2~~ — parké hors version (attend-panel : décisions produit, ezk vs mc, rapatrier lawgiver)
- ~~`20261013143324404` — uniformiser `--root` avant ET après le verbe · P3~~ — parké hors version (à-découper : spike routeur, doit respecter la sûreté flag-only des commandes d'écriture)
- ~~`20261004083838781` — `ezk config --help` lu comme un chemin (faux statut) · P3 · `groom`~~ — shipped
- ~~`20261001104806732` — `ezk-secret sync` : un manifeste de secrets par projet · P2~~ — parké hors version (attend-GitHub : pousse des secrets vers GitHub, désactivé sous github:false)
- ~~`20261001142603963` — `ezk-secret apply` : scope compte/par-app, secrets par recette · P2~~ — parké hors version (attend-dépendance : s'appuie sur ezk-secret sync)
- ~~`20261011113632688` — spike : outiller/documenter l'ajout d'une règle (fichier + bundle + profil + bind) · P2~~ — parké hors version (à-découper : investiguer→décider avant d'outiller)

### ㉒ v0.21.0 — le flux se lit et s'allège (proposée le 2026-10-14, à valider)
> Cérémonies légères pour les petits périmètres, et restitutions lisibles.
- ~~`20261010213353647` — une capture de rétro lisible, et quelque chose qui le vérifie · P1 · `groom`~~ — shipped
- ~~`20261007151859479` — chemin « lite » du sprint pour fiches triviales · P2~~ — parké hors version (à-découper : refonte de cérémonie du sprint, comportement de skill)
- ~~`20261003011750607` — le checkpoint d'ezk-sprint définit ses termes en clair · P2 · `groom`~~ — shipped
- ~~`20261013131625303` — ezk-retro : un mode light (cérémonie courte) · P3~~ — parké hors version (à-découper : comportement de skill, prose)
- ~~`20261007151859476` — ezk-debugging : skill de débogage systématique (4 phases) · P2~~ — parké hors version (à-découper : nouveau skill, non testable mécaniquement)

### ㉓ v0.22.0 — le backlog se discipline (proposée le 2026-10-14, à valider)
> Le modèle backlog / PR / grooming se resserre.
- ~~`20261003075821858` — deux formes de PR (dev rend la fiche, backlog la désigne) · P1~~ — parké hors version (attend-GitHub : modèle de PR, muet sous github:false)
- ~~`20261003201034990` — voir les PR ouvertes et les branches avant un lot ou un groom · P1~~ — parké hors version (à-découper : buildable mais multi-surface — run context + skill groom ; bon prochain pick)
- ~~`20261013131625202` — une fiche découpée ne porte pas un critère de sa sœur · P2~~ — parké hors version (à-découper : contrôle mécanique vs lentille de revue non tranché)
- ~~`20261013013553179` — le grooming applique la règle de taille (> 2 surfaces → découper) · P3 · `groom`~~ — shipped
- ~~`20261007213454366` — spike : voir toute l'histoire d'une feature au même endroit · P3~~ — parké hors version (à-découper : spike exploratoire)
- ~~`20261011112934507` — `ship-merge --local` tolère un fichier non suivi + mesure du rayon en DoR · P2~~ — parké hors version (à-découper : deux sujets mêlés, à découper)

### ㉔ v0.23.0 — l'app se cartographie (proposée le 2026-10-14, à valider)
> Exploration-app, redécoupée le 2026-11-02 (panel adverse + PO) : le carnet de tests d'abord, puis `ezk-scout` qui s'en sert, puis mission control et la mesure de valeur. L'expiration quand le code change attend cette mesure.
- ~~`20261014113049954` — cache de cartographie, Pas 1 : index statique des routes + test de valeur · P2 · `groom`~~ — split (2026-11-02, panel adverse + PO) en :
- ~~`20261102182259416` — le carnet de tests : arbre déclaré, journal, expiration par date, `status --todo` · P2 · `groom`~~ — shipped
- ~~`20261102182259505` — `ezk-scout` part du carnet et y note ses résultats · P2 · `groom`~~ — shipped
- ~~`20261102182259592` — le carnet de mission control, et la mesure de valeur sur 3 passes · P2 · `groom`~~ — shipped
- ~~`20260821210633457` — l'explorateur de features par PR (à dé-parker) · P2 · `groom`~~ — recentré le 2026-11-02 sur le siège automatique, sorti de la version ; la lentille améliorations part dans `20261102183114656` (hors version, le PO slotte)
> **Reste à caser** (le PO slotte) : `20261002130917993` (release local-first) — thème release, aiguillage en attente. (~~`20261011153019643` (step design-system dans `ezk-release`)~~ — shipped local `a55e4c27`.)
> **Rattachées au board v0.17** (pas une version libre) : `20261002115451451` (page une ligne par projet), `20260830110131228` (étapes de skill configurables), `20261013143324505` (borner `sprint:report`).

### 🧹 En continu — petits correctifs (historique)
> La fiche `20261016114857813` (lire `depends:` + désambiguïser « en cours ») a rejoint la milestone
> `preparation` — voir « Ordre de marche » en tête.
- ~~`20261004181110120` — ezk ne croit plus un INIT_CWD laissé par un pnpm parent (le test de « ezk retro note » écrivait dans le vrai dépôt) · P1, prête le 2026-10-04 · `build` (avant la rétro du run cockpit, décision PO)~~ — shipped
- ~~`0024` — supprimer le vieux code d'avant le pivot · `build`~~ — shipped #296
- ~~`0117` — corriger les signatures de domain.ts qui ne collent plus au code · `build`~~ — shipped #295
- ~~`0143` — unifier le nom des modes tokens (lean / cap / full) dans la doc · `build`~~ — shipped #295
- ~~`20260813122510737` — ezk-backlog init se trompe de version de format dans un cas · `build`~~ — shipped #295
- ~~`20260823121712844` — empêcher la régénération du backlog de viser le mauvais dossier · `build`~~ — shipped #295
- ~~`20260829132313947` — masquer les forks dans le suivi de consommation CI · `build`~~ — shipped #295

> Historique : les séquences précédentes (itérations d'août et de septembre) sont dans
> l'historique git de ce fichier, avant le 2026-09-30.
