> 🗎 Rendu de la fiche [features/20261129175144587_page-retro-se-lit-sans-effort.md](../done/20261129175144587_page-retro-se-lit-sans-effort.md)

# 20261129175144587 — La page d'une rétro se lit sans effort

**En clair.** La page d'une rétro contient tout, mais elle se lit mal. La mesure d'une proposition est loin
d'elle. Les listes du déroulé sont écrasées sur une ligne. La moitié des faits de départ est cachée dans un
cadre qui défile. On corrige ces quatre points de lecture.

**Si tu arrives frais.** Mission control est l'écran qui montre l'état des projets. Il n'invente rien
(ADR-086) : il lit ce que la méthode publie par ses commandes. Une rétro laisse une capture, un fichier
Markdown rangé dans `docs/captures/`. La page d'une rétro montre ses propositions et le texte de la capture.

## Contexte / Problème

Relevé du contrôle final du 29 novembre, vérifié dans le code :

- **La mesure.** Chaque proposition dit comment on saura qu'elle a marché : c'est sa mesure. La page ne la
  montre pas sous la proposition. `ezk retro captures --json` ne la publie pas : une proposition y porte son
  texte, son type, ses auteurs, son statut et sa décision. La mesure n'existe que dans le texte de la capture.
  Elle y prend deux formes : « Mesure : … » à la fin de chaque point de « Ce qui est proposé au PO », ou une
  ligne « P1 : … » dans une section « Les mesures ».
- **Le déroulé.** La page ne garde que le premier paragraphe de chaque section, mis sur une ligne
  (`captureSections.ts`, `oneLine`). Une liste Markdown devient « - … - … - … ».
- **Les faits de départ.** Le cadre a une hauteur fixe de 420 pixels et défile en dedans (`board.css`,
  `.retro-faits`). Sur la rétro contrôlée, 906 pixels de texte pour 420 visibles, sans aucun signe.
- **Le fichier.** La page d'une fiche a un bouton « Ouvrir le fichier » en haut à droite. La page d'une rétro
  n'a qu'un bouton « Afficher », tout en bas, dans la carte « Capture ».

## Proposition

1. **La mesure sous sa proposition.** La page lit la mesure dans le texte de la capture, qu'elle lit déjà.
   Elle l'affiche sous la proposition, en une ligne « mesure : … ». Sans mesure trouvée pour cette
   proposition, la ligne dit « mesure : non publié ». Aucune mesure n'est rattachée au hasard : si le nombre de
   points du texte diffère du nombre de propositions, toutes les lignes disent « non publié ».
2. **Le déroulé en vraies listes.** Chaque section du déroulé passe par le rendu Markdown de l'écran
   (`markdownDocument`) : listes à puces, listes numérotées, gras. La section « Les mesures » aussi.
3. **Les faits de départ visibles.** Le cadre n'a plus de défilement caché. Il montre tout le texte, ou un
   début suivi d'un bouton « Afficher la suite » qui dit ce qui reste.
4. **« Ouvrir le fichier » en haut.** Le même bouton que sur la page d'une fiche, à la même place. Il ouvre la
   page du fichier de la capture, qui montre déjà la commande pour l'éditeur.

## Critères d'acceptation

- [x] Sur une capture qui écrit « Mesure : … » dans chaque point proposé, chaque proposition affiche sa mesure
  en dessous. Un test le vérifie sur une capture d'exemple.
- [x] Sur une capture sans mesure lisible, ou dont les comptes ne tombent pas juste, chaque proposition dit
  « mesure : non publié ».
- [x] Une section du déroulé qui contient une liste s'affiche en liste : un test compte les éléments de liste.
- [x] Le cadre « Les faits de départ » ne défile plus en dedans ; si le texte est coupé, un bouton visible
  l'annonce et le déplie.
- [x] Le bouton « Ouvrir le fichier » est dans l'en-tête de la page et ouvre la page du fichier de la capture.
- [x] Aucun HTML ni lien dangereux d'une capture n'est exécuté : le rendu reste le rendu sûr de l'écran.
- [x] Capture avant / après jointe, sur la rétro du 24 novembre.

## Comment vérifier

- vue Rétro : l'adresse de l'instance de mission control (son port est celui que `pnpm cop1:dev` affiche) → Rétros → la rétro du 24 novembre (`docs/captures/2026-11-24-retro-run-interface-mission-control-process.md`)
- `pnpm --dir products/cop1/packages/web exec vitest run`
- Preuves d'écran : rétro du 24 nov. [avant](../../docs/pr-evidence/20261129175144587/retro-24nov-avant.png) / [après](../../docs/pr-evidence/20261129175144587/retro-24nov-apres.png) · rétro du 28 nov. [avant](../../docs/pr-evidence/20261129175144587/retro-28nov-avant.png) / [après](../../docs/pr-evidence/20261129175144587/retro-28nov-apres.png)

## Notes / décisions

- 2026-11-29 — Fiche née du contrôle final des 18 pages.
- 2026-11-29 — Incertitude sur la mesure. La lire dans le texte suit ce que la page fait déjà pour « En clair »
  et « Les faits de départ ». Mais le rattachement se fait par le rang : fragile si une capture numérote
  autrement. L'autre voie est un volet méthode : `ezk retro captures --json` publie un champ `mesure` par
  proposition. Elle demande de l'écrire dans l'en-tête des captures. Au pilote de choisir avant de lancer.
- 2026-11-29 — 25 captures sur 85 ont une section « Les mesures ». Dans certaines, elle donne les chiffres du
  sprint, pas une mesure par proposition : ne pas la rattacher de force.
- 2026-11-29 — « Ouvrir dans l'éditeur » n'existe nulle part comme bouton : la page du fichier montre la
  commande, elle ne la lance pas. La fiche ne demande pas ce bouton.
- 2026-11-29 — [ezk-pm] DoR : PRÊTE (7 critères, au-dessus du seuil de 6 : soupape, tout tient dans une page). Décision sur la mesure : écran seul, lue dans le texte de la capture par le rang, avec la garde « comptes différents : toutes les lignes disent non publié ». Raison : le volet méthode obligerait à réécrire l'en-tête de 64 captures déjà archivées ; la garde rend l'erreur impossible à voir, elle ne peut dire que « non publié ». À CONFIRMER PAR LE PO. Suite : le pilote crée une fiche sœur « `ezk retro captures` publie la mesure de chaque proposition » (idée, hors sprint 35).
- 2026-11-29 — [ezk-pm] Coupe de repli si la story déborde : livrer les points 2, 3 et 4 (déroulé en listes, faits visibles, bouton en haut), et sortir le point 1 (mesure) en fiche sœur.
2026-11-29 — Livrée, sans coupe. La mesure est lue dans le texte de la capture et rattachée par le rang : elle s'affiche sur 26 rétros réelles sur 64 ; sur 5 les comptes diffèrent et sur 33 aucune mesure n'est écrite : la page dit alors « mesure : non publié » et pourquoi. Limite connue, à confirmer par le PO : à comptes égaux mais ordre différent, une mesure pourrait se poser sous la mauvaise proposition ; la fiche de méthode « ezk retro captures publie la mesure » est la vraie sortie. « Les faits de départ » s'affichent en entier. Pas de bouton « Trancher » : aucune commande.


## Validation

| Modalité | Statut |
|---|---|
| Gate locale | ✅ écran : typecheck 0, tests verts après fusion de main (voir le journal du sprint) |
| Revue adverse | ✅ ezk-reviewer GO (appariement des mesures vérifié à la main sur trois rétros réelles ; mutation rejouée) |
| Before / after (UI) | [rétro du 24 nov., avant](../../docs/pr-evidence/20261129175144587/retro-24nov-avant.png) · [après](../../docs/pr-evidence/20261129175144587/retro-24nov-apres.png) · [rétro du 28 nov., avant](../../docs/pr-evidence/20261129175144587/retro-28nov-avant.png) · [après](../../docs/pr-evidence/20261129175144587/retro-28nov-apres.png) |
