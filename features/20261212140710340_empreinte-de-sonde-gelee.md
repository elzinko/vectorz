---
id: "20261212140710340"
title: "L'empreinte d'une sonde est gelée à l'ouverture d'une promesse"
type: feature
priority: P3
product: mega-city
milestone: promesses-mesurees
labels: [mesure]
status: idea
blocked:
depends: ["20261212140709207"]
pr:
evidence: none # outil de la méthode, aucun écran
created: 2026-12-12
split_from: "0165"
---

# 20261212140710340 — L'empreinte d'une sonde est gelée à l'ouverture d'une promesse

**En clair.** Les agents écriront eux-mêmes les sondes qui vérifient les promesses de la méthode, et
rien ne les empêchera d'en retoucher une en cours de route. À l'ouverture d'une promesse, le mesureur
note une empreinte de sa métrique et du code de sa sonde, puis la compare à chaque relevé. Une
retouche ne condamne rien : elle s'affiche à côté du verdict, et la rétro en parle.

**Si tu arrives frais.** Une sonde est le petit programme qui compte. Une métrique dit ce qu'il
compte. Une promesse fixe un seuil sur une fenêtre de temps. Une empreinte est une courte suite de
caractères calculée sur un fichier : elle change dès que le fichier change. Analogie : le scellé d'un
compteur d'eau. Il n'empêche pas d'ouvrir le compteur, mais le releveur voit qu'on l'a ouvert.

## Contexte / Problème

- **La boucle écrit le code qui la mesure.** Le PO l'a accepté le 2026-12-12 : c'est le prix pour ne
  plus être l'arbitre ([ADR-091](../docs/adr/ADR-091-les-promesses-de-la-methode-se-mesurent.md),
  arbitrage 3). L'ADR nomme trois garde-fous : le cas rouge obligatoire, la revue adverse de toute
  métrique nouvelle, et plus tard l'empreinte de la sonde gelée à l'ouverture de la promesse. Cette
  fiche est le troisième.
- **Le trou.** Le cas rouge et le cas vert se rejouent à chaque gate : une retouche qui casse leurs
  tests se voit. Mais une retouche peut garder ces tests au vert, ou changer les cas avec elle. Elle
  change alors ce que la sonde compte sur les vraies traces, sans bruit. Exemple : la
  [rétro du 2026-12-09](../docs/captures/2026-12-09-retro-run-process-et-regles.md), action 1, promet
  « Sur les 5 prochaines clôtures de sprint, 0 lint rouge dû au JSON du compte rendu. » Sa métrique,
  `formatage-json-compte-rendu`, compte les commits de style qui touchent un compte rendu
  `docs/sprints/*.json`. Son cas rouge vient des trois commits de formatage des sprints 107, 108 et
  109 : 43d15745, 1ba78c14 et ccbaa174. Un chemin resserré sur les comptes rendus de ces trois sprints
  compterait toujours le cas rouge : son test passerait. Il laisserait pourtant passer le commit de
  formatage d'un sprint suivant, et la promesse finirait « tenue ».
- **Aucune triche constatée à ce jour.** Le
  [brainstorm du 2026-12-12](../docs/captures/2026-12-12-brainstorm-mesurer-la-methode.md) met de côté
  les garde-fous complets tant qu'aucune triche n'est constatée. Cette fiche est le garde-fou léger.
- **Le motif existe déjà dans le code.** `rulesDigest` (`products/mega-city/src/core/project-rules.ts`)
  calcule une empreinte courte du jeu de règles effectif : les 12 premiers caractères d'un sha256, sur
  une forme canonique des règles. Elle s'imprime en tête de `.claude/rules/vectorz-project.md`, ligne
  « Empreinte du jeu effectif ». `ezk rules show --json` la publie dans son champ `digest`.

## Valeur

- **Pour le PO.** Il peut croire un verdict « tenue » sans relire le code des sondes. Une sonde changée
  pendant une fenêtre ne passe plus inaperçue.
- **Pour la rétro.** Elle voit quelles promesses ont été mesurées par une sonde changée. Elle choisit :
  relancer la fenêtre, ou garder le verdict.

## Proposition

```
  ouverture de la fenêtre        relevés suivants                 fin de la fenêtre
  ───────────────────────        ────────────────                 ─────────────────
  empreintes notées :            empreintes recalculées :         verdict « tenue »,
    déclaration  a1b2c3d4e5f6      déclaration  a1b2c3d4e5f6        avec « sonde changée
    sonde        9f8e7d6c5b4a      sonde        0c1d2e3f4a5b  ◄──   pendant la fenêtre »
```

1. **Deux empreintes par promesse.** Celle de la déclaration de la métrique : son fichier YAML. Celle
   du code de la sonde : ses fichiers source, le port pur et son adaptateur. Deux empreintes disent
   laquelle a changé. Les cas d'essai n'y entrent pas : ils prouvent la sonde, ils ne changent pas ce
   qu'elle compte sur les vraies traces. Une promesse sans métrique, que seul le PO juge, n'a pas
   d'empreinte.
2. **Notées à l'ouverture.** Le premier relevé qui trouve la fenêtre ouverte note les deux empreintes
   dans l'entrée de la promesse, quel que soit son verdict. Le mesureur n'écrit jamais dans la capture :
   la promesse y reste telle que la rétro l'a posée. Un relevé n'est jamais réécrit : l'empreinte
   d'ouverture reste lisible.
3. **Comparées à chaque relevé.** Le mesureur recalcule les deux empreintes. Si l'une diffère de
   l'ouverture, la promesse porte un signal : quelle partie a changé, et depuis quel relevé. Chaque
   relevé reporte les empreintes d'ouverture et le signal : `ezk mesure show` les lit dans le dernier
   relevé, sans rien recalculer.
4. **Le verdict le dit, sans changer de valeur.** « Tenue », « ratée » et les autres restent calculés
   comme avant. `ezk mesure show` ajoute « sonde changée pendant la fenêtre », ou « déclaration changée
   pendant la fenêtre ». Le JSON publie le signal. Mission control peut l'afficher ; il ne le déduit pas.
   Un verdict tombé ne bouge plus, dit la fiche du verdict : une retouche ne défait pas un « ratée ».
   La retouche qui compte est donc celle qui empêche un « ratée » de tomber. Le signal la montre.
5. **Une retouche honnête reste permise.** Corriger une sonde qui ment est normal. Le signal laisse la
   décision à la rétro.
6. **Le recours lourd** reste la fiche
   [Le contrat d'améliorabilité devient infalsifiable : la méthode ne note pas ses propres améliorations](20260813131259846_ameliorabilite-surfaces-gelees-gated-adr030.md) :
   un guichet d'écriture, une copie témoin hors du projet, un réveil, un arbitre extérieur. Elle reste
   parkée. Elle s'ouvre si une triche est constatée, comme le prévoit l'ADR-091.

## Critères d'acceptation

Provisoires : la fiche est une idée. Ils se fixent au groom.

- [ ] Le premier relevé qui trouve ouverte la fenêtre d'une promesse à métrique, quel que soit son
      verdict, note deux empreintes dans l'entrée de la promesse : celle de la déclaration de sa
      métrique, celle du code de sa sonde.
- [ ] Chaque relevé suivant reporte les empreintes d'ouverture et les compare aux empreintes du jour ;
      une différence donne à la promesse un signal qui nomme la partie changée et le relevé où elle
      apparaît.
- [ ] Le signal ne change pas la valeur du verdict ; `ezk mesure show` l'écrit en clair, et `--json`
      le publie.
- [ ] Trois cas d'essai figés le prouvent : une déclaration retouchée entre deux relevés donne
      « déclaration changée » ; une sonde retouchée donne « sonde changée » ; rien de changé, ou
      seulement les cas d'essai, ne donne aucun signal.
- [ ] Une promesse ouverte avant la livraison de cette fiche le dit : « empreinte non notée à
      l'ouverture », jamais un faux « inchangée ».

## Comment vérifier

Ces commandes existent quand le mesureur et cette fiche sont livrés.

```bash
pnpm --dir products/mega-city exec vitest run mesure   # les trois cas : déclaration retouchée, sonde retouchée, rien de changé
ezk mesure check                                # sans --write : calcule et affiche, n'écrit aucun relevé
ezk mesure show --json                          # promesses[] : les empreintes d'ouverture et le signal
```

- Dans un worktree jetable, `ezk mesure check --write --contexte essai` note les empreintes d'une
  promesse « en cours ». Retoucher ensuite la déclaration de sa métrique
  (`products/mega-city/metrics/<id>.yml`), puis lancer `ezk mesure check`. La promesse porte
  « déclaration changée pendant la fenêtre ». Annuler la retouche
  (`git checkout -- products/mega-city/metrics/`) : le signal disparaît.

## Glossaire

- **sonde** — un petit programme de la méthode qui compte dans une trace du travail ; il rend un
  nombre et ses preuves.
- **métrique** — la déclaration, dans un fichier YAML du catalogue, de ce qu'on compte et avec quelle
  sonde.
- **promesse** — ce qu'une décision de rétro promet : une métrique, un seuil, une fenêtre, un point de
  départ, un juge.
- **fenêtre** — la période sur laquelle une promesse se juge : un nombre de clôtures de sprint ou de
  jours, à partir de son départ.
- **relevé** — un fichier du dossier `docs/mesures/`, écrit par le mesureur, jamais réécrit.
- **verdict** — l'état d'une promesse : pas commencée, en cours, tenue, ratée, sans donnée, à juger.
- **empreinte** — une courte suite de caractères calculée sur le contenu d'un fichier ; elle change dès
  que le contenu change.
- **cas rouge, cas vert** — deux instantanés figés de traces : le rouge contient le symptôme et la
  sonde doit le compter ; le vert ne le contient pas et la sonde doit compter 0.
- **gate** — le contrôle de qualité joué avant d'intégrer une story : lint, types, tests.

## Notes / décisions

- 2026-12-12 — Écrite au statut idée, en P3 : troisième tranche de l'ADR-091. Dépend de la fiche
  [Une promesse de rétro porte sa métrique, et le mesureur rend son verdict](done/20261212140709207_promesse-de-retro-et-verdict.md),
  qui écrit les relevés.
- 2026-12-12 — Relue en revue adverse. Le trou est précisé : les cas d'essai se rejouent à chaque
  gate, la retouche dangereuse est celle qui garde leurs tests au vert. L'exemple suit la métrique de
  la fiche des métriques. Les empreintes se notent au premier relevé qui trouve la fenêtre ouverte,
  quel que soit son verdict : un premier « sans donnée » ne doit pas retarder le scellé. Le mesureur
  les écrit dans le relevé, jamais dans la capture, et chaque relevé les reporte pour
  `ezk mesure show`.
- Hypothèse : « le code de la sonde » désigne les fichiers que la fiche
  [Une métrique se déclare, et sa sonde se prouve par un cas rouge](done/20261212140709101_metrique-declaree-prouvee-par-cas-rouge.md)
  range pour chaque sonde. Si cette fiche ne relie pas une sonde à ses fichiers, celle-ci ajoute le lien.
- À trancher au groom : ce que couvre l'empreinte de la déclaration. Le fichier entier, ou seulement ce
  qui change le compte : la sonde, ses paramètres, et la question d'une métrique jugée. Comme
  `rulesDigest`, elle peut se calculer sur une forme canonique : un commentaire, un espace ou la phrase
  « en clair » ne la changent alors pas.
- Limite : un utilitaire partagé que la sonde importe échappe à l'empreinte. Couvrir tout `src/` ferait
  sonner chaque commit. Le recours reste la fiche des surfaces gelées.
- Limite : entre l'ouverture de la fenêtre et le premier relevé, une retouche passe inaperçue. Option
  gardée pour plus tard : recalculer l'empreinte d'ouverture depuis git, au commit du départ.
- Choix de cette fiche, à confirmer au groom : un signal d'empreinte ne sonne pas la cloche. La fiche
  [La clôture de sprint lance le mesureur, et une promesse ratée sonne la cloche](done/20261212140709314_mesure-a-la-cloture-et-cloche.md)
  ne prévoit que deux types d'alerte, `promesse-ratee` et `promesse-a-juger`. La rétro lit le signal
  dans `ezk mesure show`.
- La question fermée d'une métrique jugée vit dans sa déclaration
  ([Le juge agent rend un verdict cité et vérifié](20261212140710047_juge-agent-verdict-cite.md)) :
  l'empreinte de la déclaration la couvre.
- Taille : cinq critères, une surface, la commande.
