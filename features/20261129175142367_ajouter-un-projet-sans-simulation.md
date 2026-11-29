---
id: "20261129175142367"
title: "« Ajouter un projet » ne simule plus une création"
type: bug
priority: P1
product: cop1
milestone: board
version:
labels: [theme:mission-control, projets]
status: ready
blocked:
depends: []
pr:
evidence: before-after
created: 2026-11-29
---

# 20261129175142367 — « Ajouter un projet » ne simule plus une création

**En clair.** Sur la page Projets, le « + » ouvre une fenêtre avec un bouton « Créer (simulé) ». Ce bouton
fabrique un faux projet dans la page, qui disparaît au rechargement. Mission control ne doit rien inventer. La
fenêtre montre à la place la vraie commande qui inscrit un projet.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Un bouton n'existe que si une commande de la
méthode aboutit. Les projets affichés viennent d'un fichier du dépôt, le registre `supervision.registry.yaml`.

## Contexte / Problème

Le contrôle final du 29 novembre l'a relevé sur la page Projets. Faits vérifiés dans le code :

- `AddProjectModal.tsx` porte le bouton « ▸ Créer (simulé) » et le message « Projet créé (simulé) ».
- `Board.tsx` garde ces faux projets en mémoire (`addedProjects`) et les mêle aux vrais (`allProjects`). Le
  faux projet reçoit une configuration inventée (`makeNewProject`).
- Les vrais projets viennent du registre : le serveur local lit `supervision.registry.yaml`
  (`DaemonService.ts`, `boardProjects`). Trois projets y sont inscrits aujourd'hui.
- Une commande de la méthode inscrit un projet : `ezk supervision registry-add <nom> <chemin> [méthode]`.
  Elle écrit le registre et dit quel fichier elle a écrit.

La fenêtre demande aussi un « Outil (IDE) » et une « Config de départ ». Aucune commande ne prend ces deux
réglages à l'inscription.

## Proposition

1. La fenêtre « Ajouter un projet » garde deux champs : le nom du projet et le chemin de son dossier.
2. Elle montre la commande à lancer, composée avec ces deux champs :
   `ezk supervision registry-add <nom> <chemin>`. La commande se copie d'un clic. Mission control ne la lance
   pas.
3. Elle dit en clair la suite : la commande écrit le registre, et le projet apparaît dans la liste à la
   lecture suivante. Elle reprend l'avertissement de la commande : depuis un dossier de travail secondaire, le
   registre écrit doit être intégré pour que l'instance principale voie le projet.
4. Le bouton « Créer (simulé) », le message « créé (simulé) », les champs « Outil (IDE) » et « Config de
   départ » disparaissent. Le code des projets simulés disparaît avec eux.
5. Le « + » de la page Projets reste.

## Critères d'acceptation

- [ ] La fenêtre ne contient plus le mot « simulé » ni de bouton « Créer ». Un test le vérifie.
- [ ] La fenêtre montre `ezk supervision registry-add <nom> <chemin>`, mise à jour à la frappe ; un nom ou un
  chemin vide laisse la commande incomplète, visible comme telle.
- [ ] Fermer la fenêtre n'ajoute aucun projet à la liste : les projets affichés sont ceux du serveur local,
  et eux seuls. Un test le vérifie.
- [ ] Le texte de la suite (où lancer la commande, quand le projet apparaît, s'il faut relancer le serveur local)
  est celui observé après un essai de `registry-add` sur un dépôt jetable ; l'essai et son résultat sont écrits
  dans les Notes de la fiche. L'avertissement de la commande est repris mot pour mot de sa sortie.
- [ ] `addedProjects`, `createProject`, `makeNewProject` et `uniqueName` n'existent plus dans `Board.tsx`,
  sauf si un autre code les emploie encore.
- [ ] Les tests de la page Projets et du board passent ; aucun n'est affaibli.
- [ ] Capture avant / après jointe de la fenêtre.

## Comment vérifier

- vue Projets : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Projets → « + »
- `ezk help supervision` montre la commande `registry-add`
- `pnpm --dir products/cop1/packages/web exec vitest run`

## Notes / décisions

- 2026-11-29 — Fiche née du contrôle final des 18 pages.
- 2026-11-29 — Choix : la fenêtre montre la commande, elle ne la lance pas. Raison : la commande écrit un
  fichier suivi par git, et son effet dépend du dossier où tourne le serveur. Le serveur local a pourtant une
  route endormie pour ce geste (`POST /api/supervision/projects/anchor`, réglage
  `supervision.registry_add_command`, vide par défaut). La brancher est une autre story, à décider par le PO.
- 2026-11-29 — À vérifier par le développeur : `boardProjects` relit le registre à chaque lecture du board,
  mais la commande dit « redémarre le daemon » pour la surveillance des lancements. Le texte de la fenêtre
  doit dire ce qui est vrai, après essai sur un dépôt jetable.
- 2026-11-29 — `ezk help --json` range `registry-add` avec `ecritLeProjet: false`, alors qu'elle écrit le
  registre. Écart de la méthode, hors de cette fiche.
- 2026-11-29 — La maquette n'a pas cette fenêtre : son « + » est un simple lien. La fenêtre reste parce
  qu'elle explique le geste.
- 2026-11-29 — [ezk-pm] DoR : PRÊTE, après ajout d'un critère de vérité sur le texte de la fenêtre. Décision : la fenêtre MONTRE la commande, elle ne la lance pas (choix du rédacteur confirmé : plus strict que la règle « montrée puis confirmée », et l'effet dépend du dossier où tourne le serveur). À CONFIRMER PAR LE PO : brancher la route endormie qui lancerait la commande reste une autre story, à lui de la vouloir.
- 2026-11-29 — [ezk-pm] Le texte sur la suite (quand le projet apparaît, faut-il relancer le serveur local, depuis quel dossier lancer la commande) n'est pas connu : le développeur l'essaie sur un dépôt jetable et écrit ici ce qu'il a vu. Pas d'essai noté, pas de merge. Si le serveur doit être relancé, la fenêtre le dit ; sinon elle ne le dit pas.
