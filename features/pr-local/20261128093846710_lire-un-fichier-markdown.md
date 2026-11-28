> 🗎 Rendu de la fiche [features/20261128093846710_lire-un-fichier-markdown.md](../done/20261128093846710_lire-un-fichier-markdown.md)

# 20261128093846710 — Un fichier Markdown du projet ou de la méthode se lit dans mission control

**En clair.** Mission control cite des fichiers sans pouvoir les montrer : le compte rendu d'un sprint, la
capture d'une rétro, le récit d'une session, le fichier d'une compétence. La maquette a une page « Un
fichier Markdown » qui les rend lisibles. On la construit, avec une lecture gardée côté daemon.

**Si tu arrives frais.** Le daemon est le petit serveur local de mission control : il lit le dépôt et
répond à l'écran. Mission control n'invente aucune donnée (ADR-086). La maquette est la référence d'écran
du PO : page « Un fichier Markdown — SKILL.md ».

## Contexte / Problème

Plusieurs pages affichent un chemin de fichier en texte : « Fichier docs/sprints/… » sur un sprint,
« Capture » sur une rétro, « Le récit : non publié » sur une session. Le lecteur doit quitter l'écran et
ouvrir le fichier à la main. La maquette prévoit un bouton « Afficher » qui ouvre le fichier rendu.

## Proposition

1. **Une route de lecture au daemon** rend le texte d'un fichier Markdown d'un projet connu. Elle est
   gardée : seuls les fichiers `.md` situés sous la racine du projet ou sous le dossier de la méthode se
   lisent. Un chemin qui en sort, un autre type de fichier ou un fichier absent rendent une erreur claire,
   jamais un contenu.
2. **La page « Un fichier Markdown ».** En-tête : nom du fichier, chemin, bouton « Ouvrir dans l'éditeur »
   qui montre la commande sans l'exécuter. Corps : le Markdown rendu (titres, listes, tableaux, code,
   liens), jamais le texte brut.
3. **Les boutons « Afficher ».** Le compte rendu d'un sprint, la capture d'une rétro, le récit d'une
   session et le fichier d'une compétence ou d'un agent ouvrent cette page. Le fil d'Ariane ramène à la
   page d'où l'on vient.

Hors périmètre : modifier un fichier depuis l'écran ; laisser un retour sur le fichier.

## Critères d'acceptation

- [x] Depuis un sprint, « Afficher » ouvre le compte rendu rendu en Markdown ; de même pour la capture
  d'une rétro et le récit d'une session.
- [x] Le fil d'Ariane ramène à la page d'où l'on vient.
- [x] La route refuse un chemin hors du projet et de la méthode, un fichier qui n'est pas en `.md` et un
  fichier absent ; un test couvre chaque refus, dont la remontée par `..` et par lien symbolique.
- [x] Un fichier illisible affiche une phrase claire, jamais une page vide.
- [x] Capture avant / après jointe.

## Comment vérifier

- vue Fichier : http://localhost:5274 → Sprints → un sprint → Compte rendu → Afficher
- `pnpm --dir products/cop1/packages/app exec vitest run`
- `pnpm --dir products/cop1/packages/web exec vitest run`
- Preuve avant / après (page Sprints → compte rendu d'un sprint rendu) : [avant](../../docs/pr-evidence/20261128093846710/sprints-before.jpg) → [après](../../docs/pr-evidence/20261128093846710/fichier-after.jpg)

## Notes / décisions

- 2026-11-28 — La lecture est gardée parce qu'une route qui lit un chemin reçu de l'écran est une frontière
  de confinement : elle est testée à sa frontière réelle (règle du paquet `dod`).
- 2026-11-28 — Contrôle « prête » (ezk-pm) : GO. Un bouton « Afficher » n'apparaît que si la méthode publie le chemin du fichier ; sinon la ligne dit « non publié ».
- 2026-11-28 — Revue adverse (ezk-reviewer) : GO. La garde a tenu contre les remontées par « .. », les chemins absolus, les liens symboliques, l'octet nul et une origine étrangère ; aucune page tierce ne peut lire la réponse. Corrigé après revue : un fichier fait de « [ » figeait le rendu 30 secondes, il s'affiche maintenant tel quel, vite.
- 2026-11-28 — Deux limites connues, non bloquantes. (1) La lecture « méthode » couvre tout le dépôt qui porte la méthode, pas seulement son dossier : une fiche de suite la borne. (2) Un lien dur posé dans le projet vers un fichier extérieur est lu : il faut déjà un accès en écriture au disque pour le poser.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ web 533 tests · daemon 484 tests (deux passes) · tsc |
| Revue adverse | ✅ GO (ezk-reviewer · garde attaquée pour de vrai) |
| Before / after (UI) | docs/pr-evidence/20261128093846710/sprints-before.jpg → docs/pr-evidence/20261128093846710/fichier-after.jpg |
