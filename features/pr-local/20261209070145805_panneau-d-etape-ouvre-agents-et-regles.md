> 🗎 Rendu de la fiche [features/20261209070145805_panneau-d-etape-ouvre-agents-et-regles.md](../done/20261209070145805_panneau-d-etape-ouvre-agents-et-regles.md)

# 20261209070145805 — Le panneau d'une étape mène aux définitions

**En clair.** Quand on clique sur une étape du schéma Process, un panneau liste ses commandes, ses
agents et ses règles. Ces noms sont du texte mort : pour savoir ce qu'est « ezk-reviewer », il faut
quitter Process et le chercher dans l'Annuaire. La proposition : chaque agent et chaque règle du
panneau devient un lien vers sa page. On creuse le schéma, puis la définition, sans chercher.

**Si tu arrives frais.** Mission control est l'app web de cop1 (`products/cop1/packages/web`). Le
panneau d'étape est `StepPanel` dans `ProcessMap.tsx`. Les pages d'un agent et d'une règle existent
déjà (`ObjetView.tsx`) ; l'Annuaire les ouvre.

## Contexte / Problème

- Constaté le 2026-12-08 : le panneau de l'étape « Revue adverse » liste l'agent `ezk-reviewer` et
  ses règles, sans lien.
- Les pages d'un agent et d'une règle existent depuis la fiche « Pages d'une compétence, d'un agent,
  d'une règle ». Seul l'Annuaire y mène.
- Maquette validée par le PO le 2026-12-09 : le panneau renvoie vers les définitions.

## Valeur

Le schéma devient la porte d'entrée de la méthode : on part d'une étape, on ouvre l'agent qui la
joue, puis une règle qu'il applique. Le lecteur ne change plus de page pour trouver un nom qu'il
vient de lire.

## Proposition

- Dans le panneau d'une étape, chaque agent ouvre sa page d'agent.
- Chaque règle rattachée ouvre sa page de règle.
- Le fil d'Ariane de la page ouverte commence par Process. Revenir rouvre Process zoomé sur la même
  phase, l'étape toujours sélectionnée.
- Un nom sans page reste du texte : le PO humain, une règle absente du catalogue.
- Les commandes restent du texte : la méthode ne publie pas de page de commande.

## Critères d'acceptation

- [x] Dans le panneau d'une étape, chaque agent qui a une page est un lien qui l'ouvre.
- [x] Chaque règle rattachée qui existe au catalogue est un lien qui ouvre sa page.
- [x] Depuis la page ouverte, revenir à Process rouvre le schéma zoomé sur la même phase, la même
  étape sélectionnée.
- [x] Un nom sans page publiée reste du texte, sans lien mort.
- [x] Les tests du web couvrent ces points et la gate de cop1 est verte.

## Comment vérifier

```bash
pnpm --dir products/cop1/packages/web typecheck
pnpm --dir products/cop1/packages/web test -- ProcessMap ObjetPages Board
pnpm cop1:dev   # puis Process d'un projet
```

- À l'écran : zoome sur « Le sprint », sélectionne « Revue adverse », clique sur `ezk-reviewer`. La
  page de l'agent s'ouvre. Reviens : le schéma est toujours zoomé, l'étape toujours sélectionnée.
- Fais de même avec une règle du panneau.
- Captures avant / après dans `docs/pr-evidence/20261209070145805/` :
  - [avant : agents et règles en texte simple](../../docs/pr-evidence/20261209070145805/panneau-before.png)
  - [après : agents et règles en liens, la règle par son titre](../../docs/pr-evidence/20261209070145805/panneau-after.png)
  - [après : la page de l'agent, fil « Process › ezk-reviewer »](../../docs/pr-evidence/20261209070145805/agent-depuis-process-after.png)
  - [après : retour au schéma zoomé, « Revue adverse » toujours choisie](../../docs/pr-evidence/20261209070145805/retour-process-after.png)

## Données affichées et leur source

| donnée affichée | commande et champ publiés | statut |
|---|---|---|
| agents d'une étape | `ezk process show --json` → `skills[].etapes[].agents`, `.joueePar` | publié |
| règles d'une étape | `ezk process show --json` → `skills[].etapes[].regles` | publié |
| existence d'une page de règle | `ezk law show --json` → `regles[].id` | publié |
| existence d'une page d'agent | `ezk law show --json` → `objets[]` de type `agent` | publié |
| page d'une commande | aucune page publiée | retiré |

## Notes / décisions

- Maquette : écran « Process › Schéma » du canevas « Process et Règles »
  (`https://claude.ai/artifact/LQT7WeMUZrP38X49ojq1T7`). La maquette liait aussi les commandes à
  l'Annuaire ; sans page de commande, ce lien n'aurait pas de cible précise. Il est laissé de côté.
- Une ligne du panneau = un nom = une seule cible (règle d'écran du PO du 2026-11-29).
- À construire après la fiche « Une seule page Règles », pour que le retour depuis une règle mène au
  bon endroit.
- Taille : une surface (l'écran), cinq critères. Tient dans un sprint.
- 2026-12-09 : priorité P2 confirmée par le PO ; troisième du lot, après « Une seule page Règles ».
- 2026-12-09 (revue adverse, GO) : une règle du panneau s'affiche par son titre clair, son identifiant
  en bulle. Le menu Process rouvre toujours la vue d'ensemble ; seul le fil d'Ariane d'une page
  ouverte depuis le schéma y revient au même zoom.
- 2026-12-09 : les commandes du panneau restent du texte (aucune page de commande publiée).


## Validation

| Modalité | Statut |
|---|---|
| Gate locale (typecheck + tests web + lint) | ✅ |
| Revue adverse ezk-reviewer | ✅ GO |
| Before / after (UI) | ✅ docs/pr-evidence/20261209070145805/ |
