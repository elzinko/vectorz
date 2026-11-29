> 🗎 Rendu de la fiche [features/20261129175150122_pages-d-activite-reliees-entre-elles.md](../done/20261129175150122_pages-d-activite-reliees-entre-elles.md)

# 20261129175150122 — Les pages d'activité se relient entre elles

**En clair.** Les pages Sprints, Sessions et Rétros nomment leurs voisins sans y mener. « rétro : faite » ne
s'ouvre pas. Le lien de session d'un sprint ramène à la liste de toutes les sessions. On pose quatre liens qui
manquent, chacun vers le bon objet.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Une session est une séance de travail. Elle
enchaîne des sprints. Une rétro relit un ou plusieurs sprints. La maquette du PO relie ces trois objets dans
les deux sens.

## Contexte / Problème

Relevé du contrôle final du 29 novembre, vérifié dans le code :

- **« rétro : faite ».** Dans la liste Sprints, c'est une pastille de texte (`SprintsView.tsx`, `RetroChip`).
  La méthode publie pourtant le fichier de la rétro (`ezk board show --json`, `sprints[].retro`). La page sait
  déjà ouvrir une rétro (`onOpenRetro`).
- **« N fiches citées ».** Sur la page d'une session, ce lien fait défiler la page jusqu'au bloc du bas
  (`SessionsView.tsx`, `scrollToFiches`). La maquette ouvre la page Fiches, filtrée sur ces fiches. La page
  Fiches sait déjà recevoir une liste imposée (`initialScope`).
- **La session d'un sprint.** Dans la liste Sprints et sur la page d'un sprint, le lien « session … » ouvre la
  liste des sessions, pas la session (`Board.tsx`, `onOpenSession={() => go('sessions')}`). La carte
  « Session » de la page Sprint ne s'ouvre pas hors de ce lien.

Le rattachement d'un sprint à sa session existe déjà dans l'autre sens : la page d'une session trouve ses
sprints par la branche quand elle est publiée, sinon par la période (`sessionsModel.ts`).

## Proposition

1. **« rétro : faite » ouvre la rétro** du sprint, dans la liste Sprints et sur la page d'un sprint.
2. **« N fiches citées » ouvre la page Fiches**, filtrée sur les fiches de la session, avec une puce qui nomme
   la session. Le compte de la page ouverte égale le compte du lien.
3. **La carte « Session » de la page Sprint ouvre la session**, d'un clic n'importe où sur la carte.
4. **Le lien de session de la liste Sprints ouvre CETTE session.** L'écran retrouve la session avec la même
   règle que la page Session : la branche, sinon la période. Si aucune session publiée ne réclame le sprint, le
   nom reste du texte, sans lien.

Rappel de forme : dans une ligne déjà cliquable, on n'ajoute pas un titre-lien vers le même objet. Un lien vers
un AUTRE objet est permis : la rétro ou la session, dans une ligne de sprint. La règle est livrée, voir
[Dans une ligne ou une tuile cliquable, le titre n'est plus un lien en plus](../done/20261129160038195_ligne-cliquable-sans-texte-lien.md).

## Critères d'acceptation

- [x] Dans la liste Sprints, cliquer « rétro : faite » ouvre la page de la rétro publiée pour ce sprint, et
  n'ouvre pas le sprint. Un test le vérifie.
- [x] Sur la page d'une session, « N fiches citées » ouvre Fiches avec N résultats et la puce de la session.
- [x] La carte « Session » d'un sprint et le lien de session de la liste ouvrent la même session, celle qui
  liste ce sprint sur sa propre page. Un test fait l'aller-retour.
- [x] Un sprint qu'aucune session publiée ne réclame affiche sa session en texte, sans lien mort.
- [x] Capture avant / après jointe de la liste Sprints.

## Comment vérifier

- vue Sprints : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Sprints → le sprint 51, « rétro : faite » ; puis Sessions → une session → « fiches citées »
- `pnpm --dir products/cop1/packages/web exec vitest run`
- Preuves d'écran : liste Sprints [avant](../../docs/pr-evidence/20261129175150122/sprints-avant.png) / [après](../../docs/pr-evidence/20261129175150122/sprints-apres.png) · au clic : [la rétro](../../docs/pr-evidence/20261129175150122/arrivee-retro.png) · [la session](../../docs/pr-evidence/20261129175150122/arrivee-session.png) · [les fiches citées](../../docs/pr-evidence/20261129175150122/arrivee-fiches.png)

## Notes / décisions

- 2026-11-29 — Fiche née du contrôle final des 18 pages.
- 2026-11-29 — Pas de doublon avec
  [Les liens de la maquette qui manquent entre les pages](../done/20261129163317024_liens-manquants-entre-les-pages.md) :
  elle traite Version, Loi, DoD, DoR, Vue d'ensemble, Fichier et Agent. Celle-ci traite Sprints, Sessions,
  Rétros et la cloche.
- 2026-11-29 — Limite de la donnée, vue dans `ezk board show --json` : aucune des 28 sessions publiées ne
  porte sa branche ni la liste de ses sprints, et 92 sprints sur 97 n'ont pas de branche. Le rattachement se
  fait donc par la période. Les cinq derniers sprints appartiennent à une session encore ouverte, que le
  journal ne publie pas : leur session restera du texte. La fiche
  [`ezk board session <branche> --json`](../20261114131614424_ezk-board-session-json.md) comblerait ce trou.
- 2026-11-29 — Seuls 2 sprints sur 97 ont « rétro : faite » aujourd'hui (sprints 50 et 51) : c'est là que le
  lien se teste.
- 2026-11-29 — [ezk-pm] DoR : PRÊTE, après retrait de « Échap ferme la cloche » (point 5 et son critère), passé à la fiche « La cloche range ses alertes par type et nomme le projet » : même fichier (`AlertsBell.tsx`), évite un conflit. Reste quatre liens.
- 2026-11-29 — [dev O, sprint 35] Décision sur « N fiches citées » : le nombre du lien est celui que la page Fiches
  montre à l'ouverture (titre publié, parkées masquées par défaut), lu par la même fonction que sa liste
  (`citedInFiches`). Ce que Fiches ne montre pas est dit à côté : « 55 fiches citées (sur 59 : 1 parkée masquée,
  3 sans titre publié) ». Aucune fiche montrable : un texte, pas de lien. Retirer la puce « parkée : masquée » fait
  apparaître les parkées. Limite : une recherche posée dans la barre du haut avant le clic filtre en plus la liste.
- 2026-11-29 — [dev O, sprint 35] Le lien de session d'un sprint se nomme d'après sa branche, sinon d'après le jour de
  la session qui le range (« session du 2026-11-04 »). La session se retrouve par la même règle que la page Session
  (`holdsSprint`, partagée avec `attach`) : l'aller-retour tombe juste.
- 2026-11-29 — [ezk-pm] Voie « Board.tsx » : vague 3, après la fiche « Ajouter un projet » (`onOpenSession` vit dans `Board.tsx`). Elle passe avant « Un sprint montre son but » (mêmes fichiers `SprintsView.tsx` et `SessionsView.tsx`). Pas de fusion avec elle : onze critères feraient une story trop lourde.
2026-11-29 — Livrée, les quatre liens ; chacun a un test au niveau de l'écran complet, qui clique et lit la page d'arrivée. Sur l'instance du pilote : « 55 fiches citées (sur 59 : 1 parkée masquée, 3 sans titre publié) » ouvre une liste de 55 résultats. Une session se retrouve par son rang dans la liste publiée, parce qu'aucune des 28 sessions ne porte de branche ; la même règle sert à l'aller et au retour. Limites notées par la revue : si une recherche est déjà posée dans la barre du haut, la liste des Fiches peut montrer moins que le nombre annoncé — c'est le comportement de tous les liens vers les Fiches, à trancher par le PO ; si un jour deux sessions publiaient le même numéro de sprint, il apparaîtrait sur deux pages. Seuls les sprints 50 et 51 ont une rétro « faite » : les captures anciennes ne nomment pas leurs sprints.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran : typecheck 0, tests verts après fusion de main (voir le journal du sprint) |
| Revue adverse | ✅ ezk-reviewer GO (mutation rejouée : faire ouvrir la première session au lieu de la bonne fait rougir trois tests) |
| Before / after (UI) | [liste Sprints, avant](../../docs/pr-evidence/20261129175150122/sprints-avant.png) · [après](../../docs/pr-evidence/20261129175150122/sprints-apres.png) · [clic : la rétro](../../docs/pr-evidence/20261129175150122/arrivee-retro.png) · [clic : la session](../../docs/pr-evidence/20261129175150122/arrivee-session.png) · [clic : les fiches citées](../../docs/pr-evidence/20261129175150122/arrivee-fiches.png) |
