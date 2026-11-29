---
id: "20261128124923433"
title: "Mission control reprend l'habillage de la maquette : pastilles, boutons, lignes et tuiles cliquables"
type: feature
priority: P1
product: cop1
milestone: board
version:
labels: [theme:mission-control, design]
status: ready
blocked:
depends: []
pr:
evidence: before-after
created: 2026-11-28
---

# 20261128124923433 — Mission control reprend l'habillage de la maquette : pastilles, boutons, lignes et tuiles cliquables

**En clair.** L'app a les bonnes pages, mais pas l'allure de la maquette. Ses pastilles sont grises, ses
boutons discrets, et seul le texte se clique là où la maquette rend toute la ligne cliquable. On reprend
l'habillage commun de la maquette, une fois pour toutes les pages.

**Si tu arrives frais.** Mission control est l'écran de cop1. La maquette est la référence d'écran du PO : un canevas de 29 pages, relu par lui en novembre. Son « design system », ce sont ses règles d'habillage communes : polices, couleurs, pastilles, boutons, tableaux, cartes.
Le canevas de la maquette : https://claude.ai/artifact/Q6UFuLx4BoCon1CLNrmcTP (pages `project/*.dc.html`, chacune avec sa feuille de style).

## Contexte / Problème

Retour du PO du 28 novembre, après avoir tout regardé : « la maquette est plus jolie que l'implémentation ».
Ses constats :

- les lignes des tableaux ne sont pas cliquables ;
- les tuiles de la page Projets ne sont pas cliquables, seuls leurs textes le sont ;
- dans les tableaux, la maquette a des pastilles et des boutons plus soignés ;
- « en général je préfère le design system de la maquette ».

Les fiches du run décrivaient le contenu de chaque page, pas son apparence. Chaque développeur a réutilisé
les styles en place. Le résultat est juste, mais terne.

## Proposition

On reprend les règles d'habillage de la maquette, à la source : ses feuilles de style.

1. **Polices et couleurs** : les mêmes que la maquette (texte, fond, traits, accent).
2. **Pastilles** : en police à chasse fixe, arrondies, colorées par sens. Une couleur par étape de fiche
   (idée, prête, en sprint, en revue, livrée), par priorité, pour un objectif, une version, un sprint, une
   rétro, un état « ok » ou « attention », un blocage.
3. **Blocages en français** : « différée », « attend un panel », « attend un design », « attend une revue »,
   à la place des mots anglais bruts. Une seule table de correspondance, dans l'écran.
4. **Boutons** : un bouton principal plein (« Groomer », « Versionner »), un bouton secondaire à contour, un
   bouton discret. Le « i » d'information et « Afficher plus » comme dans la maquette.
5. **Lignes cliquables** : dans un tableau ou une liste, toute la ligne ouvre l'objet. Elle se surligne au
   survol. Les liens et boutons posés dans la ligne gardent leur propre action.
6. **Tuiles cliquables** : une tuile ouvre son objet, où qu'on clique dessus. Elle se surligne au survol.
7. **Menu** : sans icônes, comme la maquette. L'entrée active garde son fond bleu clair.
8. **Accessibilité** : une ligne ou une tuile cliquable s'atteint au clavier et s'ouvre avec Entrée.

Hors périmètre : le diagramme « Process de la méthode — vectorz », que le PO veut garder tel quel. La mise en
page propre à chaque page fait l'objet de deux fiches sœurs.

## Critères d'acceptation

- [ ] Les pastilles de l'app ont la forme, la police et les couleurs de la maquette, pour chaque sens listé
  plus haut.
- [ ] Un blocage s'affiche en français, en pastille ; aucune valeur connue de la table ne s'affiche brute.
- [ ] Une valeur de blocage absente de la table s'affiche telle quelle, en pastille neutre, jamais masquée ni
  devinée ; un test le prouve.
- [ ] Dans les tableaux et les listes d'objets, un clic n'importe où sur la ligne ouvre l'objet ; un lien ou
  un bouton de la ligne garde son action propre.
- [ ] Sur Projets et sur la Vue d'ensemble, un clic n'importe où sur une tuile ouvre son objet.
- [ ] Une ligne ou une tuile cliquable s'atteint au clavier et s'ouvre avec Entrée.
- [ ] Le menu n'a plus d'icônes.
- [ ] Le diagramme de la page Process est inchangé.
- [ ] Captures avant / après jointes, à côté de la maquette, pour Projets, Fiches et Sprints.

## Comment vérifier

- vue Projets : http://localhost:5273 → Projets
- vue Fiches : http://localhost:5273 → Fiches
- vue Sprints : http://localhost:5273 → Sprints
- `pnpm --dir products/cop1/packages/web exec vitest run`

## Notes / décisions

- 2026-11-28 — Fiche née du retour du PO sur l'apparence, en cours de run.
- 2026-11-29 — Contrôle « prête » (ezk-pm) : GO après deux ajouts (lien de la maquette, repli des blocages inconnus). Traduire un blocage dans l'écran est de la présentation d'une valeur publiée, comme les niveaux des agents : une table fermée et unique, repli sur la valeur brute.
