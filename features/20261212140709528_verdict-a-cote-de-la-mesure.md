---
id: "20261212140709528"
title: Les pages Rétro et Règle montrent le verdict à côté de la mesure
type: feature
priority: P2
product: cop1
milestone: promesses-mesurees
version:
labels: [mesure]
status: ready
depends: ["20261212140709423"]
pr:
evidence: before-after
created: 2026-12-12
---

# 20261212140709528 — Les pages Rétro et Règle montrent le verdict à côté de la mesure

**En clair.** La page d'une rétro et la page d'une règle montrent déjà la phrase de mesure. Aucune ne
dit si la promesse tient. Cette fiche pose le verdict à côté de la phrase (« tenue », « ratée »…) : la
mesure et son résultat se lisent au même endroit.

**Si tu arrives frais.** Une **promesse** est la mesure chiffrée d'une proposition de rétro. Le
**mesureur** de la méthode lui rend un **verdict** : « tenue », « ratée »… La page « Mesures » de
mission control les liste tous
([Mission control montre les promesses et les métriques en place](done/20261212140709423_mission-control-page-mesures.md)).
Ici, le même verdict s'affiche là où la mesure se lit déjà. Les fiches de cet objectif portent une
lettre, de A à K : le glossaire, en bas, relie chaque lettre à sa fiche.

## Contexte / Problème

- **La page d'une rétro.** Sous chaque proposition, elle écrit « mesure : … » (`MeasureText` et
  `publishedMeasure`, `products/cop1/packages/web/src/board/RetrosView.tsx`). Sur la rétro du
  2026-12-09, cinq propositions portent une phrase. Aucune ne dit où on en est.
- **La page d'une règle.** Elle découpe le texte en sections (`RuleSections`, `ObjetView.tsx`). Le
  repère « **Mesure (removability).** » y devient la section « Mesure » (`ruleSections.ts`). Exemple
  vécu : la règle `development/ouvrir-le-sprint-avant-de-construire` est née de la rétro du 2026-12-01
  (proposition 2). Sa mesure dit : « Sur les 5 prochains runs : 0 développeur lancé avant un `start`
  réussi. » Sa page ne dit pas si c'est tenu.
- **Le lien entre une règle et sa promesse manque.** Le champ `target` d'une action ne le donne pas.
  Il nomme la couche où la règle est rangée : `global`, `projet`, `agent:<nom>` ou `skill:<nom>`
  (expression `TARGET`, `products/mega-city/src/core/retro-capture.ts`). Il ne nomme pas la règle. Pour
  la proposition 2 du 2026-12-01, `target` vaut `skill:ezk-product-build`. Aujourd'hui, le lien
  n'existe qu'en prose, des deux côtés. La décision de la capture nomme la règle : « règle
  development/ouvrir-le-sprint-avant-de-construire… ». La ligne « Origine » du fichier de la règle
  nomme la capture et la proposition. Un écran ne joint pas deux phrases : il lui faut un champ.

## Valeur

- **Pour le PO.** Il lit le résultat là où il lit déjà la mesure : sur la rétro qu'il a tranchée, sur
  la règle qu'il applique.
- **Pour la rétro suivante.** Sur la page de la rétro précédente, chaque proposition dit si elle a
  tenu. La rétro suivante part de là (ADR-091).
- **Pour la loi.** Une règle dont la promesse a raté le montre sur sa propre page. C'est la candidate
  à retirer, à ajuster ou à outiller.

## Proposition

**Commande (méthode).**

- Le champ `promesse:` d'une action gagne une clé facultative `regle:` : l'id de la règle née de la
  proposition. C'est l'id que publie `ezk law show --json` (`regles[].id`) pour une règle du
  catalogue, ou `ezk rules show --json` (`rules[].id`) pour une règle du projet.
- Le parseur de `retro-capture.ts` la lit avec le reste de la promesse. Il ne vérifie que sa forme :
  `<catégorie>/<nom>` pour une règle du catalogue, `<nom>` pour une règle du projet.
- `ezk retro captures --check` vérifie en plus, au bord, que la règle existe : au catalogue de la
  méthode, ou dans `.vectorz/rules/` du projet. C'est le contrôle que la fiche B pose pour la métrique
  et la fiche de départ. Il ne tourne que sur une capture à ranger. Une règle retirée plus tard
  (`ezk-retro retire` supprime son fichier) ne rend donc jamais une ancienne capture illisible.
- Le gabarit de capture (`products/mega-city/skills/ezk-retro/references/capture-template.md`) décrit
  la clé, à côté de `promesse:` : la rétro la pose quand l'action range une règle.
- `ezk mesure show --json` la publie dans `promesses[].regle`, à `null` quand la promesse ne nomme pas
  de règle. Le contrat de la commande et son exemple suivent.
- Si la fiche G est déjà livrée, cette fiche pose `regle:` sur les promesses des propositions 2 à 4
  du 2026-12-01 (voir les notes).

**Serveur.** La source du daemon qui relaie `ezk mesure show --json` (fiche D) relaie aussi `regle`.

**Écran** (`products/cop1/packages/web/src/board/`).

- **Page d'une rétro.** La ligne d'une proposition (`ProposalRow`, `RetrosView.tsx`) cherche sa
  promesse dans `ezk mesure show --json` : `promesses[].capture` égale le fichier de la rétro, et
  `promesses[].rang` égale le rang de la proposition. Juste après « mesure : … », elle pose le badge du
  verdict et l'étiquette du juge. Une action publiée dans `a_outiller[]` reçoit le badge « à
  outiller » : l'écran ne le déduit pas de la phrase de mesure. Une action absente des deux listes ne
  change pas.
- **Sans relevé, ou sans lecture.** Sans relevé, la méthode publie des listes vides : une phrase en
  tête de la carte des propositions le dit, et aucune ligne ne prend de badge. Si les mesures sont
  indisponibles, une phrase dit pourquoi, au même endroit. C'est la place de la ligne « mesures : non
  publié — raison » que la carte a déjà (`RetrosView.tsx`).
- **Page d'une règle.** La section « Mesure » (`RuleSections`, `ObjetView.tsx`) reçoit une ligne par
  promesse dont `regle` égale l'id de la règle : le badge, le juge, l'avancement de la fenêtre, et un
  lien vers la rétro (`openRetro`, `Board.tsx`). Si le texte n'a pas de section « Mesure », la ligne
  s'affiche sous le texte, sous ce titre.
- La lecture est celle de la page Mesures : même route `/api/mesures/<projet>`, même lecture par
  `useDaemonContract`. Les badges ont les mots et les couleurs de cette page. Comme sur elle, un
  « sans donnée » porte sa raison en petit gris, sur les deux pages.

**Maquette d'abord.** Les deux pages existent déjà dans la
[maquette de mission control](https://claude.ai/artifact/Q6UFuLx4BoCon1CLNrmcTP). La planche
ci-dessous y ajoute le verdict. Le PO l'a validée le 2026-12-12 : la fiche ne porte plus
`blocked: design`, et le build peut partir.

## Critères d'acceptation

- [ ] **Le verdict sur la page d'une rétro.** À côté de « mesure : … », une proposition qui porte une
  promesse montre le badge de son verdict et l'étiquette de son juge. Une action que la méthode publie
  dans `a_outiller[]` montre « à outiller ». Les autres ne changent pas. La jointure passe par la
  capture et le rang publiés, jamais par le texte.
- [ ] **La carte reste juste sans relevé ni lecture.** Sans relevé, une phrase en tête de la carte des
  propositions dit que le mesureur n'a pas encore tourné, et aucune ligne ne prend de badge. Si les
  mesures sont indisponibles, les lignes restent celles d'aujourd'hui, et la carte le dit une fois,
  avec la raison. Jamais un verdict inventé.
- [ ] **Une promesse peut nommer sa règle.** La clé facultative `regle:` est lue dans `promesse:`,
  décrite par le gabarit de capture, publiée par `ezk mesure show --json` dans `promesses[].regle`
  (`null` sinon), et relayée par le daemon. Le parseur refuse une forme fausse. `ezk retro captures
  --check` refuse une règle introuvable, sur la capture à ranger seulement.
- [ ] **Le verdict dans la section « Mesure » d'une règle.** Quand une promesse nomme la règle, la
  section montre une ligne par promesse : le badge, le juge, l'avancement de la fenêtre, et un lien
  vers sa rétro, seule cible de la ligne. Une règle qu'aucune promesse ne nomme garde sa section telle
  quelle.
- [ ] **Preuve avant/après.** La page de la rétro du 2026-12-09, avant puis après : un badge sur
  chaque proposition qui a une promesse, « à outiller » sur chaque action publiée ainsi. La page d'une
  règle se prouve par un test d'écran, puis par une capture dès qu'une promesse du dépôt nomme une
  règle.

## Comment vérifier

```bash
# 0. Un clone frais compile d'abord les paquets que le daemon importe.
pnpm build

# 1. La clé regle: est lue, contrôlée au bord, et publiée.
pnpm --dir products/mega-city test -- retro-capture mesure
ezk --root . retro captures --check docs/captures/2026-12-09-retro-run-process-et-regles.md; echo "EXIT=$?"
# → EXIT=0 : une capture sans regle: reste valide
ezk mesure show --json | jq '[.promesses[] | {capture, rang, verdict, regle}]'

# 2. Le daemon la relaie ; l'écran pose les badges.
pnpm --dir products/cop1/packages/app test -- ezkMesureShowSource
pnpm --dir products/cop1/packages/web test -- RetrosView ObjetView
pnpm --dir products/cop1/packages/web typecheck
```

Puis lance mission control (`pnpm cop1:dev`) sur le projet vectorz :

1. Rétros, puis la rétro du 2026-12-09 : chaque proposition qui a une promesse porte son badge ; une
   action publiée « à outiller » porte ce badge. Avant le premier relevé, une seule phrase le dit en
   tête de la carte.
2. Règles, puis `development/ouvrir-le-sprint-avant-de-construire` : la section « Mesure » montre le
   verdict dès qu'une promesse nomme la règle. Sans promesse, elle ne change pas.

Prends les captures avant et après, puis arrête l'instance (règle du projet « arrêter l'instance de
preuve »).

## Données affichées et leur source

| donnée affichée | commande et champ publiés | statut (publié / à publier / retiré) |
|---|---|---|
| phrase de mesure, inchangée | `ezk retro captures --json` → `captures[].actions[].mesure` | publié |
| badge du verdict d'une proposition | `ezk mesure show --json` → `promesses[].verdict`, joint par `promesses[].capture` et `promesses[].rang` | à publier (fiche B) |
| étiquette du juge | `ezk mesure show --json` → `promesses[].juge` | à publier (fiche B) |
| raison d'un « sans donnée » | `ezk mesure show --json` → `promesses[].sans_donnee` | à publier (fiche B) |
| badge « à outiller » | `ezk mesure show --json` → `a_outiller[].capture` et `a_outiller[].rang` | à publier (fiche B) |
| phrase « aucun relevé » en tête de la carte | `ezk mesure show --json` → `releve` à `null` (les listes sont alors vides) | à publier (fiche B) |
| phrase « mesures indisponibles », avec sa raison | `GET /api/mesures/<projet>` → l'état `unavailable` du daemon et sa raison | à publier (fiche D) |
| règle visée par une promesse | `ezk mesure show --json` → `promesses[].regle` | à publier (cette fiche) |
| id de la règle de la page | `ezk law show --json` → `regles[].id` | publié |
| avancement de la fenêtre | `ezk mesure show --json` → `promesses[].fenetre.n`, `.horloge`, `.ecoule` | à publier (fiche B) |
| lien vers la rétro : sa cible et son rang | `ezk mesure show --json` → `promesses[].capture` et `promesses[].rang` | à publier (fiche B) |
| lien vers la rétro : sa date et son titre | `ezk retro captures --json` → `captures[].date` et `captures[].theme`, joints par `captures[].file` | publié |

## La planche à dessiner

Le PO a validé ces planches le 2026-12-12. Elles sont rangées sous le titre « Promesses mesurées »
de la maquette :

- [la rétro du 2026-12-09 avec ses verdicts](https://claude.ai/artifact/Q6UFuLx4BoCon1CLNrmcTP#artboard-RetroVerdicts) ;
- [la règle et sa promesse](https://claude.ai/artifact/Q6UFuLx4BoCon1CLNrmcTP#artboard-RegleVerdict) ;
- [les états du verdict](https://claude.ai/artifact/Q6UFuLx4BoCon1CLNrmcTP#artboard-VerdictsEtats) : la
  rétro sans relevé, la rétro sans lecture des mesures, et une règle sans promesse.

**La page d'une rétro** (page Rétro de la maquette). La phrase « mesure : … » garde sa place sur la
ligne de chaque proposition. Juste après elle vient :

- le badge du verdict, aux mots et aux couleurs de la page Mesures, puis l'étiquette du juge en petit
  gris (« mesuré ») ;
- ou un badge gris « à outiller », pour une action que la méthode publie ainsi ;
- ou rien, pour toute autre action.

Le badge reste sur la ligne de la mesure. La pastille de décision (« adoptée », « écartée », « en
attente ») reste à droite. « adoptée » est déjà verte (`ok`), comme le badge « tenue » : c'est la place
qui les distingue, et la planche doit le rendre évident.

```text
3 · L'intégration d'une story ne supprime plus la branche de session…              [adoptée]
    feature · proposée par architecture, dev · Retenue par le PO : fiche … au backlog.
    mesure : Sur les 5 prochains runs, 0 branche de session recréée à la main…  [ratée] mesuré
4 · Le rangement d'un document sur la branche principale ne crie plus « échec »…   [adoptée]
    feature · proposée par qualite, produit · Retenue par le PO : fiche … au backlog.
    mesure : 0 annonce « LOCAL-FAILED » alors que le commit est sur la branche…  [tenue] mesuré
5 · Ajouter le cas de ce run à la fiche existante « Le portier retient… »           [adoptée]
    action · proposée par produit, dev · Retenue par le PO : cas du 2026-12-09 ajouté…
    mesure : La fiche porte le cas daté du 2026-12-09 et passe « prête »…       [à outiller]
```

La ligne 4 montre le cas à rendre évident : la pastille « adoptée » à droite, le badge « tenue » sur la
ligne de la mesure, tous deux verts.

Données d'exemple : la rétro du 2026-12-09, avec les mêmes verdicts que la planche de la page
Mesures, pour que la navigation entre les deux pages reste juste. Proposition 1 : « pas commencée ·
mesuré ». Proposition 2 : « en cours · mesuré ». Proposition 3 : « ratée · mesuré ». Proposition 4 :
« tenue · mesuré ». Proposition 5 : « à outiller ». Ces verdicts sont des exemples, pas des mesures.

Deux états à dessiner :

- **Aucun relevé.** Une seule phrase en tête de la carte des propositions : « Aucun relevé : le
  mesureur n'a pas encore tourné. » Les lignes restent sans badge.
- **Mesures indisponibles.** Une seule phrase au même endroit : « Verdicts indisponibles : raison. »
  Les lignes restent sans badge.

**La page d'une règle** (page Règle de la maquette). Dans la carte « Le texte », section « Mesure
(removability) », sous la phrase de mesure, une ligne par promesse :

```text
MESURE (REMOVABILITY)
Sur les 5 prochains runs : 0 développeur lancé avant un start réussi.
[sans donnée] mesuré · 5 sur 5 clôtures · promesse de la rétro du 2026-12-01, proposition 2 ›
              aucun lancement de ezk-dev dans la fenêtre
```

Le verdict d'exemple est celui de la même promesse sur la planche de la page Mesures. Un « sans
donnée » porte sa raison dessous, comme sur cette page.

Le lien vers la rétro est la seule cible de la ligne. Deux promesses sur la même règle donnent deux
lignes. Une règle sans promesse garde sa section telle quelle : ni badge, ni « à outiller ». La
planche des états le montre sur la règle `agent-ops/pipe-garde-le-code-de-sortie`, qu'aucune promesse
ne nomme.

## Glossaire

- **promesse** — la mesure chiffrée d'une proposition de rétro : une métrique, un seuil, une fenêtre,
  un point de départ et un juge. Elle vit dans le champ `promesse:` d'une capture de rétro.
- **mesureur** — la commande `ezk mesure check`. Elle rend le verdict de chaque promesse et l'écrit
  dans un relevé.
- **relevé** — un fichier daté du dossier `docs/mesures/`, écrit par le mesureur, jamais réécrit.
- **verdict** — le résultat d'une promesse : pas commencée, en cours, tenue, ratée, sans donnée, à
  juger.
- **juge** — qui rend le verdict : la sonde (« mesuré »), un agent, ou le PO.
- **à outiller** — une proposition qui a sa phrase de mesure, mais pas encore de promesse chiffrée.
  La méthode la publie dans `a_outiller[]` ; une proposition écartée n'y figure pas.
- **`target`** — le champ d'une action de rétro qui dit où ranger une règle adoptée : dans la loi
  globale, dans le projet, ou rattachée à un agent ou à une compétence.
- **règle du catalogue, règle du projet** — une règle du catalogue vit dans la méthode
  (`products/mega-city/rules/`) ; une règle du projet vit dans `.vectorz/rules/` (ADR-0050).
- **au bord** — au moment où une capture est rangée, par `ezk retro captures --check`. Une lecture
  ordinaire des captures ne refait pas ce contrôle.
- **maquette** — l'artefact claude.ai où chaque écran est dessiné, puis validé par le PO, avant d'être
  construit. Une **planche** est le dessin d'un écran dans la maquette.
- **fiches A à K** — les fiches de l'objectif « Les promesses de la méthode se mesurent », dans
  l'ordre de leur numéro. Cette fiche-ci est la E. Celles qu'elle cite :
  - B : [Une promesse de rétro porte sa métrique, et le mesureur rend son verdict](done/20261212140709207_promesse-de-retro-et-verdict.md) ;
  - D : [Mission control montre les promesses et les métriques en place](done/20261212140709423_mission-control-page-mesures.md) ;
  - G : [Les sondes du travail de sprint, et la conversion des promesses restantes](20261212140709747_sondes-du-travail-de-sprint.md) ;
  - J : [Les mesures des règles deviennent des promesses](20261212140710153_mesures-des-regles-en-promesses.md).

## Notes / décisions

- **Origine.** ADR-091, section 8 : « Les pages Rétro et Règle montrent le verdict à côté de la phrase
  de mesure qu'elles affichent déjà. »
- **Dépend de** [Mission control montre les promesses et les métriques en place](done/20261212140709423_mission-control-page-mesures.md) :
  la route, la lecture et les badges. Les verdicts viennent de
  [Une promesse de rétro porte sa métrique, et le mesureur rend son verdict](done/20261212140709207_promesse-de-retro-et-verdict.md).
- **Fait vérifié : `target` ne nomme pas la règle.** Les trois règles nées de la rétro du 2026-12-01
  ont pour `target` `skill:ezk-product-build` (proposition 2), puis `projet` (propositions 3 et 4). D'où
  la clé `regle:`. Elle s'ajoute à la promesse de la fiche B sans rien y changer : elle est facultative.
- **Fait vérifié : les règles du projet n'ont pas de page Règle.** Sur vectorz, `ezk law show --json`
  ne publie que les 99 règles du catalogue de la méthode (`comptes.total`, relevé le 2026-12-12) :
  toutes viennent de `products/mega-city/rules/`. Les trois règles de `.vectorz/rules/` n'y figurent
  pas. Seul `ezk rules show --json` les publie, et mission control ne le lit pas : la page Règles
  affiche « Contrat du projet : non publié » (`LawView.tsx`). Les propositions 3 et 4 du 2026-12-01 ont
  créé deux de ces règles. Leur verdict se lira sur la page Rétro et sur la page Mesures, pas sur une
  page Règle. Une page pour ces règles est hors périmètre.
- **Fait vérifié : le titre de la section.** Le code titre la section « Mesure » : `titreConnu` retire
  la parenthèse de « Mesure (removability) » (`ruleSections.ts`). La maquette écrit « Mesure
  (removability) ». Le badge vit dans cette section, quel que soit son titre.
- **Qui pose `regle:` sur les règles du 2026-12-01.** Aucune promesse du dépôt ne nomme encore de
  règle. Les promesses des propositions 2 à 4 du 2026-12-01 viennent de
  [Les sondes du travail de sprint, et la conversion des promesses restantes](20261212140709747_sondes-du-travail-de-sprint.md).
  Les ids à poser : `development/ouvrir-le-sprint-avant-de-construire`,
  `un-seul-run-construit-a-la-fois`, `arreter-instance-de-preuve`. La fiche livrée en second pose la
  clé. Si cette fiche-ci passe d'abord, la fiche G la pose, comme elle le dit. Si la fiche G passe
  d'abord, cette fiche-ci la pose. La première capture d'une page Règle vient alors, sur
  `development/ouvrir-le-sprint-avant-de-construire`.
- **La clé sert aussi à la reprise des règles.**
  [Les mesures des règles deviennent des promesses](20261212140710153_mesures-des-regles-en-promesses.md)
  attend de cette fiche un champ structuré, et le remplira dans sa capture de reprise. Avec `regle:`,
  chaque règle reprise montre son verdict sur sa page.
- **Taille.** 5 critères, trois surfaces : la commande (une clé facultative), le serveur (un champ
  relayé), l'écran (deux pages). Pourquoi pas de découpe : la clé seule ne se voit nulle part, et la
  page Règle ne montre rien sans elle. Les trois touches sont petites et tiennent dans un sprint. Si le
  PO préfère, la clé passe dans la fiche B ; cette fiche garde alors le relais et l'écran.
- **Priorité P2.** La page Mesures, en P1, donne déjà tous les verdicts. Celle-ci les rapproche de la
  lecture de tous les jours.
