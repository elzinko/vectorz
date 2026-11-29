> 🗎 Rendu de la fiche [features/20261129160038195_ligne-cliquable-sans-texte-lien.md](../done/20261129160038195_ligne-cliquable-sans-texte-lien.md)

# 20261129160038195 — Dans une ligne ou une tuile cliquable, le titre n'est plus un lien en plus

**En clair.** Dans les tableaux de mission control, toute la ligne s'ouvre d'un clic. Mais le titre est resté
un lien à l'intérieur : deux cibles pour le même geste. Le PO l'a relevé le 29 novembre. On garde la ligne
comme seule cible, et le titre redevient du texte.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Depuis le sprint 31, une
ligne de tableau ou une tuile ouvre son objet d'un clic n'importe où dessus. La maquette du PO fait de même,
et elle écrit le titre en texte sombre, sans soulignement. La maquette est la référence d'écran.

## Contexte / Problème

Quand les lignes sont devenues cliquables, le bouton du titre est resté dessous. Résultat : le titre
s'affiche en lien, parfois bleu et souligné, alors que la ligne entière fait déjà le même geste. Au
clavier, la touche Tab s'arrête deux fois par ligne. Le contrôle final du 29 novembre l'a vu aussi sur la
page d'un objectif. Mot du PO : « si les lignes sont cliquables, il ne faut pas que le texte soit cliquable
en plus dans les tableaux ».

Pages touchées : Fiches, Sprints, Sessions, Rétros, Recettes, Objectifs, Versions, Loi, les onglets de
l'Annuaire, les listes des pages de détail, les tuiles de Projets et de la Vue d'ensemble.

## Proposition

1. **Une seule cible par ligne.** Dans une ligne ou une tuile qui s'ouvre d'un clic, le titre est du texte :
   couleur du texte, pas de soulignement, pas de bouton ni de lien dessous.
2. **Le clavier garde son chemin.** Tab s'arrête une fois sur la ligne. Entrée ou Espace l'ouvre. La ligne
   dit ce qu'elle ouvre à un lecteur d'écran, par le titre de l'objet.
3. **Les autres gestes restent.** Un bouton, un menu « ⋯ » ou un lien vers un AUTRE objet (un objectif, une
   version, une session) posé dans la ligne garde son action propre, et son apparence de lien.
4. **Le survol montre la cible.** La ligne entière change de fond au survol et au focus, comme la maquette.
5. Une liste dont les lignes ne s'ouvrent PAS garde ses liens : la règle ne vaut que là où la ligne est la
   cible.

## Critères d'acceptation

- [x] Sur chaque page listée, le titre d'une ligne ou d'une tuile cliquable est du texte : ni lien, ni
  bouton, ni soulignement. Un test par page le vérifie (aucun `a` ni `button` ne porte le titre).
- [x] Un clic n'importe où sur la ligne l'ouvre ; sélectionner du texte pour le copier n'ouvre rien.
- [x] Au clavier : un seul arrêt de Tab par ligne ; Entrée et Espace l'ouvrent ; un lecteur d'écran lit
  le titre de l'objet. Le fond de la ligne change au survol et au focus. Un test le vérifie.
- [x] Les boutons, menus et liens vers un autre objet posés dans la ligne gardent leur action.
- [x] Les tests de chaque page passent ; aucun n'est affaibli.
- [x] Capture avant / après jointe pour Fiches et pour la page d'un objectif.

## Comment vérifier

- vue Fiches : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Fiches, puis Objectifs → un objectif
- `pnpm --dir products/cop1/packages/web exec vitest run`
- Preuves d'écran : page d'un objectif [avant](../../docs/pr-evidence/20261129160038195/objectif-avant.png) / [après](../../docs/pr-evidence/20261129160038195/objectif-apres.png) · Fiches [avant](../../docs/pr-evidence/20261129160038195/fiches-avant.png) / [après](../../docs/pr-evidence/20261129160038195/fiches-apres.png)

## Notes / décisions

- 2026-11-29 — Contrôle « prête » (ezk-pm) : GO, à tirer SEULE en tête du sprint suivant. Elle touche presque
  toutes les vues et `board.css` : rien ne se construit en même temps sur ces fichiers. Le mécanisme existe :
  `openable()` dans `clickable.ts` rend déjà la ligne cliquable ; la story retire le bouton `linkbtn` du titre
  et donne à la ligne son nom accessible (`aria-label` du titre, `role` adapté). Elle ne change aucun
  comportement de données. Elle tient en une story parce que le geste est le même partout ; si elle déborde,
  couper : (a) listes (Fiches, Sprints, Sessions, Rétros, Recettes, Objectifs, Versions), (b) Loi, Annuaire,
  pages de détail, tuiles.

- 2026-11-29 — Demande du PO pendant le sprint 33. Elle rejoint un écart du contrôle final : sur la page
  d'un objectif, les titres de fiche étaient des liens bleus soulignés, la maquette les met en texte sombre.
2026-11-29 — Livrée. Le titre d'une ligne ou d'une tuile cliquable est du texte sur treize vues ; la ligne porte le nom « Ouvrir <titre> ». Décision du pilote : les deux boutons « Voir le lancement » de la page Sessions faisaient le même geste que leur ligne, la maquette ne les a pas, ils sont retirés. Les listes dont la ligne ne s'ouvre pas gardent leurs liens (détail d'un paquet de la Loi, table DoD). Compromis connu, relevé par la revue : un lecteur d'écran qui tabule entend « Ouvrir <titre> » et pas les pastilles de la ligne ; deux fiches de même titre portent le même nom.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran : typecheck 0, 885 tests (après fusion de main) |
| Revue adverse | ✅ ezk-reviewer GO (13 vues relues, mutation rejouée : un bouton de titre remis fait rougir le test) |
| Before / after (UI) | [page d'un objectif, avant](../../docs/pr-evidence/20261129160038195/objectif-avant.png) · [après](../../docs/pr-evidence/20261129160038195/objectif-apres.png) · [Fiches, avant](../../docs/pr-evidence/20261129160038195/fiches-avant.png) · [après](../../docs/pr-evidence/20261129160038195/fiches-apres.png) |
