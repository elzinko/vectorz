> 🗎 Rendu de la fiche [features/20261129175145693_fenetre-lancer-une-retro-tous-les-sprints.md](../done/20261129175145693_fenetre-lancer-une-retro-tous-les-sprints.md)

# 20261129175145693 — La fenêtre « Lancer une rétro » montre tous les sprints

**En clair.** Pour lancer une rétro, on coche des sprints dans une fenêtre. On n'y voit jamais les sprints déjà
relus : ils sont loin dans la liste, et rien ne dit qu'ils existent. La commande qui partira n'apparaît
qu'après un premier clic. On montre les deux d'entrée.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Il n'écrit que par une commande de la méthode,
montrée puis confirmée. Ici la commande dépose une demande de rétro ; une session la jouera plus tard.

## Contexte / Problème

Le contrôle final du 29 novembre a noté : « la fenêtre ne liste que les sprints sans rétro, 12 sur 97 ». La
vérification dans le code nuance ce constat :

- La fenêtre liste tous les sprints publiés, 12 à la fois, avec « Afficher plus (12 sur 97 sprints) »
  (`RetroDemande.tsx`).
- Un sprint déjà relu y est grisé, avec la note « déjà relu : rétro du 2026-11-04 » (`demandeRetro.ts`,
  `sprintChoices`). La note donne une date, pas le nom de la rétro.
- La donnée vient de la méthode : `ezk board show --json` publie `sprints[].retro`. Aujourd'hui 2 sprints sur
  97 nomment leur rétro. Ils sont aux rangs 47 et 48 : il faut trois clics sur « Afficher plus » pour les voir.
- La commande n'apparaît qu'à l'étape de confirmation, après le clic sur « Lancer la rétro sur les sprints
  cochés ». La maquette la montre dès le survol du bouton.

Le défaut réel : rien ne dit qu'il existe des sprints déjà relus, ni lesquels, ni quelle commande partira.

## Proposition

1. **Un compte en tête de liste**, tiré de la même liste que les lignes : « 97 sprints · 95 sans rétro · 2
   déjà relus ». Un sprint dont la méthode ne publie pas la rétro est compté à part : « rétro non publiée ».
2. **Un sprint déjà relu dit le nom de sa rétro.** La ligne grisée affiche le thème de la capture et sa date.
   Le nom mène à la page de cette rétro. Si la capture n'est plus publiée, la ligne garde le chemin du fichier.
3. **Les sprints relus se trouvent.** Un filtre « tous / sans rétro / déjà relus » en tête de la fenêtre. Le
   compte de « Afficher plus » suit le filtre.
4. **La commande se voit avant le clic.** Sous la liste, la fenêtre affiche la commande telle qu'elle partira,
   mise à jour à chaque case cochée. Sans case cochée, elle dit « coche au moins un sprint ». L'étape de
   confirmation reste : rien ne part avant « Confirmer ».

## Critères d'acceptation

- [x] La fenêtre affiche le compte « N sprints · X sans rétro · Y déjà relus », égal au nombre de lignes de
  chaque sorte. Un test le vérifie.
- [x] Un sprint déjà relu est grisé, ne se coche pas, et affiche le thème de sa rétro. Un test le vérifie.
- [x] Le filtre « déjà relus » ne laisse que ces sprints ; « Afficher plus » annonce le bon reste.
- [x] La commande `ezk retro note … --type demande <sprints>` est visible dès qu'une case est cochée, avant
  tout clic sur « Lancer ». Elle est la même que celle de l'étape de confirmation.
- [x] Rien n'est envoyé au serveur local avant « Confirmer ». Le test existant le garde.
- [x] Capture avant / après jointe de la fenêtre.

## Comment vérifier

- vue Rétros : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Rétros → « Lancer une rétro », puis la même fenêtre depuis la page d'un sprint
- `ezk board show --json` donne `sprints[].retro` à comparer
- `pnpm --dir products/cop1/packages/web exec vitest run`
- Preuves d'écran : fenêtre [avant](../../docs/pr-evidence/20261129175145693/fenetre-avant.png) / [après, un sprint coché](../../docs/pr-evidence/20261129175145693/fenetre-apres.png) · [filtre « déjà relus »](../../docs/pr-evidence/20261129175145693/fenetre-filtre-relus.png) · [recherche](../../docs/pr-evidence/20261129175145693/fenetre-recherche.png)

## Notes / décisions

- 2026-11-29 — Fiche née du contrôle final des 18 pages.
- 2026-11-29 — Le constat du rapport était en partie faux : la fenêtre liste déjà tous les sprints, par pages
  de 12, et grise les sprints relus. La fiche garde ce qui manque vraiment : le compte, le nom de la rétro, le
  filtre, la commande visible.
- 2026-11-29 — Limite de la donnée : 63 captures sur 64 ne nomment pas leurs sprints. Un vieux sprint peut
  donc avoir été relu sans que la méthode le sache. Il s'affiche « sans rétro » et se coche. La fenêtre doit le
  dire en une phrase, comme le fait déjà l'infobulle de la page d'un sprint.
- 2026-11-29 — Livré (sprint 35). Compte en tête (`countPhrase`, même liste que les lignes), filtre par état avec
  son compte et recherche, nom de la rétro en lien vers elle (depuis la page Rétros ; la fenêtre ouverte depuis la
  page d'un sprint écrit le nom sans lien tant que `SprintsView` ne passe pas `onOpenRetro`), commande visible dès
  qu'une case est cochée. Les demandes en attente se lisent dans les alertes `retro-demandee` : pendant la lecture,
  le compte dit « demandes en attente : lecture… ». Compte sur l'instance du pilote : 98 sprints, 96 sans rétro,
  2 déjà relus, 0 demandé, 0 non publié.
- 2026-11-29 — Commande montrée = commande lancée. L'écran (`retroRequestCommand`) et le serveur local
  (`retroRequestWriter.ts`) la composent chacun ; un test de chaque côté pose la même ligne en dur. Essais avec
  le `ezk` de la branche, sur un clone jetable, ligne montrée par l'écran + `--root <clone>` :

  | État du sprint à l'écran | Cochable ? | Code de sortie | Réponse de la méthode |
  |---|---|---|---|
  | un sprint sans rétro | oui | 0 | note déposée dans `.git/ezk/retro-notes/` |
  | deux sprints sans rétro | oui | 0 | une note nomme les deux |
  | déjà relu (retro = capture) | non | 1 | « sprint déjà relu … cité par docs/captures/… » |
  | sans rétro + déjà relu, cochés ensemble | impossible à l'écran | 1 | refusé en bloc, rien écrit |
  | déjà demandé (même sprint reposé) | non | 1 | « sprint déjà demandé … demande en attente » |
  | slug sans compte rendu | n'est jamais listé | 1 | « sprint inconnu » |
- 2026-11-29 — [ezk-pm] DoR : PRÊTE. Vague 3, voie « Rétros » (après la fiche sur la page d'une rétro). Elle ne touche `RetrosView.tsx` que pour passer le lien vers la page de la rétro.
2026-11-29 — Livrée. Sur l'instance du pilote : 98 sprints, 96 sans rétro, 2 déjà relus (les sprints 50 et 51), 0 déjà demandé. La commande montrée dès qu'une case est cochée est celle que le serveur local lance après confirmation ; un test de chaque côté la compare au même texte. Ajout du pilote à l'intégration : depuis la page d'un sprint aussi, le nom de la rétro qui a relu un sprint ouvre cette rétro. Limites notées par la revue : un sprint coché puis masqué par le filtre reste dans la demande, visible dans la commande mais sans phrase dédiée ; si la lecture des demandes en attente échoue, un sprint déjà demandé redevient cochable, l'en-tête le dit et la méthode refuse à l'envoi ; l'écran et le serveur composent chacun la commande, la garantie tient par deux tests et non par un code partagé.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran 1051 tests · serveur local 722 tests (après fusion de main) |
| Revue adverse | ✅ ezk-reviewer GO (commande montrée et commande lancée comparées au même texte des deux côtés ; pas de mutation rejouée, écriture refusée au relecteur) |
| Before / after (UI) | [fenêtre, avant](../../docs/pr-evidence/20261129175145693/fenetre-avant.png) · [après, un sprint coché](../../docs/pr-evidence/20261129175145693/fenetre-apres.png) · [filtre « déjà relus »](../../docs/pr-evidence/20261129175145693/fenetre-filtre-relus.png) · [recherche](../../docs/pr-evidence/20261129175145693/fenetre-recherche.png) |
