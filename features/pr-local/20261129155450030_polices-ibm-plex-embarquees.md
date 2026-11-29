> 🗎 Rendu de la fiche [features/20261129155450030_polices-ibm-plex-embarquees.md](../done/20261129155450030_polices-ibm-plex-embarquees.md)

# 20261129155450030 — Mission control embarque les polices IBM Plex de la maquette

**En clair.** La maquette est écrite en IBM Plex : Sans pour le texte, Mono pour les pastilles et les
chiffres. L'app demande déjà ces polices, mais le poste ne les a pas : elle retombe sur les polices du
système. On les range dans l'app, pour qu'elle les affiche partout, sans réseau.

**Si tu arrives frais.** Une police « embarquée » est un fichier livré avec l'app, que le navigateur charge
depuis le poste. La maquette, elle, les télécharge chez Google à chaque ouverture. Mission control est un
outil local : il ne doit dépendre d'aucun site pour s'afficher. La maquette est la référence d'écran du PO.

## Contexte / Problème

La feuille de style de l'app déclare `"IBM Plex Sans"` et `"IBM Plex Mono"` en tête de ses deux familles.
Aucun fichier de police n'est livré. Sur un poste sans IBM Plex, le texte s'affiche donc dans la police du
système : les pastilles, les chiffres et les titres n'ont pas la forme de la maquette. Le PO l'a relevé le
28 novembre : « je préfère le design system de la maquette ». Il a dit oui à l'embarquement le 29 novembre.

## Proposition

1. **Les fichiers** viennent des paquets `@fontsource/ibm-plex-sans` et `@fontsource/ibm-plex-mono`, posés en
   dépendances de l'écran. Ils sont sous licence libre (SIL Open Font License). Le lanceur de l'écran les
   range avec le reste, sans appel à un site au chargement.
2. **Les graisses** sont celles de la maquette : Sans 400, 500, 600 et 700 ; Mono 400, 500 et 600. Rien de
   plus : chaque graisse en trop alourdit l'app.
3. **Les alphabets** : latin et latin étendu, pour les accents du français. Pas les autres.
4. La police du système reste la solution de repli, dans le même ordre qu'aujourd'hui.
5. **Le diagramme de la page Process ne change pas de forme** : ses textes gardent leur taille et leur place.
   Si la nouvelle police fait déborder un texte du diagramme, on le signale au lieu de retoucher le diagramme.

## Critères d'acceptation

- [x] Sur un poste sans IBM Plex installée, le texte de l'app s'affiche en IBM Plex Sans, les pastilles et
  les chiffres en IBM Plex Mono. Un test ou une mesure dans le navigateur le prouve.
- [x] Au chargement, l'app n'appelle aucun site extérieur pour ses polices : l'onglet Réseau du navigateur ne
  montre aucune requête vers `fonts.googleapis.com` ni `fonts.gstatic.com`, et un test garde le CSS sans URL externe.
- [x] Seules les sept graisses de la maquette sont livrées, en latin et latin étendu.
- [x] Le diagramme de la page Process garde ses textes à leur place : capture avant / après posée côte à
  côte, aucun texte coupé ni débordant.
- [x] La licence des polices est citée dans le dépôt, à côté de la dépendance.
- [x] Capture avant / après jointe pour une page de liste et une page de détail.

## Comment vérifier

- vue Fiches : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Fiches, puis Process
- `pnpm --dir products/cop1/packages/web exec vitest run`
- dans le navigateur : `document.fonts.check('14px "IBM Plex Sans"')` rend `true`
- Preuves d'écran, avant / après côte à côte : [liste Fiches](../../docs/pr-evidence/20261129155450030/liste-fiches.png) · [une fiche](../../docs/pr-evidence/20261129155450030/detail-fiche.png) · [Process](../../docs/pr-evidence/20261129155450030/process.png)

## Notes / décisions

- 2026-11-29 — Contrôle « prête » (ezk-pm) : GO. Touche `board.css` (bloc `@font-face` en tête), le `package.json` de l'écran et son lanceur : à tirer en parallèle de la ligne cliquable, qui ne touche pas la même zone du CSS. Le build installe deux paquets du registre : le verrou `pnpm-lock.yaml` est à relire au merge.

- 2026-11-29 — Décision du PO : « Oui, embarque-les ». La question était posée depuis le sprint 31.
2026-11-29 — Livrée. Les paquets déclarent leurs alphabets sans plage de caractères : l'app écrit ses propres déclarations (14 faces, woff2 seul) dans `fonts.css`, avec les plages des paquets. Versions épinglées exactes, parce que les chemins des fichiers sont écrits en dur. Deux limites connues, conformes à la maquette : aucun italique n'est livré (la maquette n'en charge pas), et les flèches « → », « ← » et les signes « ⋯ ✓ ⚙ » ne sont pas dans les alphabets livrés, donc la police du système les dessine. Le diagramme Process n'a pas été touché : 0 texte coupé sur 326, avec et sans police.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran : typecheck 0, 871 tests ; build de production : 14 fichiers woff2, aucun autre |
| Revue adverse | ✅ ezk-reviewer GO (2 passes : code, puis preuves d'écran rejouées sur le build de production) |
| Before / after (UI) | [liste Fiches](../../docs/pr-evidence/20261129155450030/liste-fiches.png) · [une fiche](../../docs/pr-evidence/20261129155450030/detail-fiche.png) · [Process](../../docs/pr-evidence/20261129155450030/process.png) |
