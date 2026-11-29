> 🗎 Rendu de la fiche [features/20261129175142367_ajouter-un-projet-sans-simulation.md](../done/20261129175142367_ajouter-un-projet-sans-simulation.md)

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

- [x] La fenêtre ne contient plus le mot « simulé » ni de bouton « Créer ». Un test le vérifie.
- [x] La fenêtre montre `ezk supervision registry-add <nom> <chemin>`, mise à jour à la frappe ; un nom ou un
  chemin vide laisse la commande incomplète, visible comme telle.
- [x] Fermer la fenêtre n'ajoute aucun projet à la liste : les projets affichés sont ceux du serveur local,
  et eux seuls. Un test le vérifie.
- [x] Le texte de la suite (où lancer la commande, quand le projet apparaît, s'il faut relancer le serveur local)
  est celui observé après un essai de `registry-add` sur un dépôt jetable ; l'essai et son résultat sont écrits
  dans les Notes de la fiche. L'avertissement de la commande est repris mot pour mot de sa sortie.
- [x] `addedProjects`, `createProject`, `makeNewProject` et `uniqueName` n'existent plus dans `Board.tsx`,
  sauf si un autre code les emploie encore.
- [x] Les tests de la page Projets et du board passent ; aucun n'est affaibli.
- [x] Capture avant / après jointe de la fenêtre.

## Comment vérifier

- vue Projets : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Projets → « + »
- `ezk help supervision` montre la commande `registry-add`
- `pnpm --dir products/cop1/packages/web exec vitest run`
- Preuves d'écran : [avant](../../docs/pr-evidence/20261129175142367/avant.png) · [après, champs vides](../../docs/pr-evidence/20261129175142367/apres-vide.png) · [après, champs remplis](../../docs/pr-evidence/20261129175142367/apres-rempli.png)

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
- 2026-11-29 — [dev] ESSAI de `ezk supervision registry-add` sur un siège jetable (binaire de la branche, registre à part). La fenêtre dit ce qui suit.
  - Où la lancer : depuis le dépôt de la méthode. Le routeur `ezk` refuse ailleurs (code 2, « tu n'es dans aucun dépôt de la méthode »).
  - Quand le projet apparaît : à la lecture suivante du board, sans relancer le serveur local. Un serveur local lancé sur le siège jetable listait `siege` seul ; après `registry-add`, sans redémarrage, `/api/board` listait `siege` et `nouveau`. La liste relit le registre à chaque lecture (`DaemonService.boardProjects`) ; la page redemande le board toutes les 15 s.
  - Le conseil « redémarre le daemon cop1 » vise la surveillance des lancements (dossiers surveillés calculés une fois au démarrage, `DaemonService` l. 118-120), pas la liste. La fenêtre le dit ainsi.
  - Avertissement repris mot pour mot de la sortie, depuis un worktree : « c'est la copie d'un worktree : committe-la et merge-la, sinon mission control et le daemon cop1 lancés depuis le dossier principal ne verront pas ce projet. »

  | Cas | Code | Ce que la commande dit |
  |---|---|---|
  | nom valide + dossier qui existe | 0 | `✓ registre : projet « … » ajouté`, `fichier écrit : …`, puis `→ redémarre le daemon cop1 pour activer la surveillance (watchers).` |
  | idem depuis un worktree | 0 | idem + l'avertissement ci-dessus (sans le conseil de redémarrer) |
  | nom déjà pris | 2 | `✗ projet déjà présent dans le registre (id=…)` |
  | dossier déjà inscrit, autre nom | 2 | `✗ projet déjà présent dans le registre (path=…)` |
  | chemin inexistant | 2 | `✗ chemin introuvable : …` |
  | chemin = un fichier | 0 | accepté |
  | dossier qui n'est pas un dépôt git | 0 | accepté : la commande ne regarde pas git |
  | nom avec espace, entre guillemets | 0 | inscrit tel quel |
  | nom avec espace, sans guillemets | 2 | `✗ chemin introuvable : …/projet` (le shell coupe le nom en deux) |
  | nom avec `/`, `;`, `$(x)`, `&`, `|`, `*`, accent | 0 | inscrit tel quel : aucune validation du nom |
  | nom vide `""` | 0 | inscrit sous le nom du dossier |
  | chemin absent, ou 4 arguments | 2 | `✗ Usage: supervision:registry-add <id> <chemin-du-projet> [method]` |
  | hors d'un dépôt de la méthode (via le routeur) | 2 | `tu n'es dans aucun dépôt de la méthode. Lance-la depuis ce dépôt…` |

  Conséquences pour l'écran : la commande ne valide presque rien (nom libre, pas de test git). L'écran protège donc le nom et le chemin pour le shell (guillemets simples quand il le faut), garde la commande incomplète tant qu'un champ est vide, refuse un nom déjà dans la liste (la méthode le refuserait, et la liste vient du même registre), et dit que la méthode validera l'existence du dossier et le doublon de chemin. Le détail brut est dans le compte rendu du développeur (dossier de captures du sprint 35).
- 2026-11-29 — [dev] La route endormie `POST /api/supervision/projects/anchor` n'est pas touchée ni branchée : décision réservée au PO.
2026-11-29 — Livrée. La fenêtre montre `ezk supervision registry-add <nom> <chemin>`, protégée pour le shell, sans la lancer. Essai réel : le projet apparaît dans la liste sans relancer le serveur local ; seule la surveillance des lancements demande une relance. Ajout du pilote après la revue : un nom ou un chemin qui commence par un tiret est refusé, parce que la commande le lirait comme une option. Limite assumée : un nom qui commence par « ~ » est développé par le shell. Non branchée, décision réservée au PO : la route du serveur local qui saurait lancer la commande. Faiblesse de la méthode, hors fiche : `registry-add` accepte n'importe quel nom et un fichier à la place d'un dossier.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran : typecheck 0, tests verts après fusion de main (voir le journal du sprint) |
| Revue adverse | ✅ ezk-reviewer GO (30 saisies hostiles passées par un vrai shell : aucune injection ; un tiret en tête refusé après revue) |
| Before / after (UI) | [avant](../../docs/pr-evidence/20261129175142367/avant.png) · [après, vide](../../docs/pr-evidence/20261129175142367/apres-vide.png) · [après, rempli](../../docs/pr-evidence/20261129175142367/apres-rempli.png) |
