---
id: "20261212140709423"
title: Mission control montre les promesses et les métriques en place
type: feature
priority: P1
product: cop1
milestone: promesses-mesurees
version:
labels: [mesure]
status: shipped
depends: ["20261212140709207", "20261212140709314"]
pr: "local (4fd3feaa)"
evidence: before-after
created: 2026-12-12
---

# 20261212140709423 — Mission control montre les promesses et les métriques en place

**En clair.** Les rétros promettent des chiffres, mais aucun écran ne dit si ces promesses tiennent.
Cette fiche ajoute à mission control une page « Mesures » : le verdict de chaque promesse, et les
métriques en place. Tu vois d'un coup d'œil ce qui tient, ce qui a raté, et ce qui reste à outiller.

**Si tu arrives frais.** Mission control est l'écran web de la méthode : il affiche ce qu'elle publie
en `--json`, sans rien calculer. Une **promesse** est la mesure chiffrée d'une proposition de rétro ;
une **métrique** dit ce qu'on compte ; le **mesureur** rend un verdict par promesse et l'écrit dans un
**relevé**. Les fiches de cet objectif portent une lettre, de A à K. Le glossaire, en bas, reprend ces
mots et relie chaque lettre à sa fiche.

## Contexte / Problème

Chaque proposition de rétro porte une phrase de mesure. Sur vectorz, 9 actions en portent une, dans
deux captures : la rétro du 2026-12-01 (propositions 1 à 4) et celle du 2026-12-09 (propositions 1
à 5). Depuis le 1er décembre, la page d'une rétro affiche cette phrase
([La page d'une rétro affiche la mesure que la méthode publie](20261201223349166_mission-control-affiche-la-mesure-publiee.md)).
Mais rien ne dit si la promesse tient.

L'essai du 2026-12-12 montre ce que ce silence coûte
([brainstorm « mesurer la méthode »](../../docs/captures/2026-12-12-brainstorm-mesurer-la-methode.md)).
La règle « le tuyau garde le code de sortie » date du 1er novembre. Une sonde d'essai a compté depuis
4 commandes à risque, dont 2 le 12 décembre. Aucun écran ne l'avait montré.

L'[ADR-091](../../docs/adr/ADR-091-les-promesses-de-la-methode-se-mesurent.md), accepté le 2026-12-12,
fait mesurer les promesses par la méthode. Le même jour, le PO a demandé à **voir les métriques en
place dans mission control**. Mission control n'a aucune page pour cela. La maquette non plus : aucune
de ses pages ne montre un verdict.

## Valeur

- **Pour le PO.** Il ne veut plus être l'arbitre des mesures (ADR-091). Une page lui dit ce qui tient
  et ce qui a raté, sans ouvrir une seule capture.
- **Pour la rétro suivante.** Elle part des verdicts. La liste « à outiller » lui montre aussi les
  mesures encore écrites en prose.
- **Pour la confiance.** Chaque chiffre vient d'un relevé daté. L'absence de relevé et la panne se
  disent en mots, jamais par un zéro.

## Proposition

**Écran** (`products/cop1/packages/web/src/board/`).

- Une nouvelle vue `mesures`. Son id rejoint `VIEW_IDS` (`viewIds.ts`). Son entrée « Mesures » rejoint
  `PROJECT_NAV` (`Board.tsx`), juste après « Rétros ». Son rendu et son fil d'Ariane rejoignent ceux de
  `Board.tsx`.
- Son écran rejoint le carnet de tests `.vectorz/carto/mission-control.yml`, avec deux actions : ouvrir
  la rétro d'une promesse, ouvrir la déclaration d'une métrique. Le test `cartoTree.test.ts` compare
  ce carnet à `VIEW_IDS`.
- La page lit les mesures par `useDaemonContract` (`useDaemonContract.ts`), avec une lecture
  `{ path: 'mesures', field: 'mesures' }`, sur le modèle de `RETROS_READING` (`retroCaptures.ts`).
- Toute la ligne est cliquable, par `openable` (`clickable.ts`). Aucun lien ni bouton dedans.
- Une ligne de promesse, ou de la liste « à outiller », ouvre la page de sa rétro par
  `openRetro({ file, title })` (`Board.tsx`). Le titre de la rétro vient de `ezk retro captures --json`,
  déjà relayé. La cloche fait déjà cette jointure (`alertTarget`, `nowAlerts.ts`). Une rétro absente
  de cette liste laisse la ligne sans cible, comme dans la cloche : rien n'est inventé.
- Une ligne de métrique ouvre la page Fichier de sa déclaration par `showFile(fichier, 'methode')`
  (`Board.tsx`). La fiche B ne publie que la couche `methode` : la couche `projet` viendra avec la
  fiche H.
- La page Fichier (`FileView.tsx`) montre un fichier `.yml` tel quel, en bloc de code. Elle ne le lit
  pas comme du Markdown.
- La panne reprend la carte `Unavailable` (`PlanBits.tsx`).
- La cloche (`nowAlerts.ts`) : `promesse-ratee` et `promesse-a-juger` rejoignent `NowAlertType` et
  `ALERT_WORD`, avec les mots « promesse ratée » et « promesse à juger ». `GROUPS` leur donne deux
  intertitres, « Promesses ratées » et « Promesses à juger », juste après « Propositions à trancher » :
  ce sont aussi des suites de rétro. `alertTarget` mène chacune à la rétro de sa promesse, par son
  champ `fichier`, comme `proposition-retro`. La fiche C publie ces alertes, et confie ces touches
  d'écran à cette fiche.

**Serveur** (`products/cop1/packages/app/src/features/`).

- Une source `EzkMesureShowSource`, sur le modèle d'`EzkRetroCapturesSource`
  (`board/ezkRetroCapturesSource.ts`). Elle lance `ezk --root <projet> mesure show --json`. Elle
  accepte `schema_version` 1, refuse toute autre version, et traduit champ par champ.
- Un gestionnaire `setMesuresHandler` et la route `GET /api/mesures/<projet>` dans
  `daemon/infrastructure/HttpServer.ts`, branchés dans `daemon/application/DaemonService.ts` comme
  `setRetrosHandler`.
- La lecture gardée (`daemon/infrastructure/guardedFile.ts`) connaît deux types de fichier : le
  Markdown et l'image. Elle en gagne un troisième : la déclaration d'une métrique. Un lecteur
  `metricFileReader.ts`, sur le modèle de `markdownFileReader.ts`, rend la même réponse
  `{ path, name, text }`. Il n'accepte un `.yml` ou un `.yaml` que sous le dossier
  `products/mega-city/metrics/` de la méthode. La route `/api/file/<projet>` choisit son lecteur par
  l'extension. Un `.yml` ailleurs reste refusé : un fichier de configuration peut porter un secret.
- La fermeture d'une alerte (`board/alertCloser.ts`) accepte les deux types de la cloche. Leur id,
  `<capture>#<rang>`, se vérifie comme celui de `proposition-retro` (`checkAlertId`).

**Maquette d'abord.** La planche décrite plus bas est dessinée dans la
[maquette de mission control](https://claude.ai/artifact/Q6UFuLx4BoCon1CLNrmcTP). Le PO l'a validée le
2026-12-12 : la fiche ne porte plus `blocked: design`, et le build peut partir.

## Critères d'acceptation

- [x] **Une page « Mesures », une seule source.** Le menu du projet gagne « Mesures », juste après
  « Rétros ». La page lit `ezk mesure show --json`, relayé par le daemon sur `/api/mesures/<projet>`,
  et n'en déduit rien. Le daemon refuse une sortie d'une autre version de contrat, et le dit.
- [x] **Les promesses.** Chaque promesse montre sa proposition en clair, le badge de son verdict, sa
  valeur face au seuil, l'avancement de sa fenêtre (« 3 sur 5 clôtures »), son départ et l'étiquette
  de son juge : « mesuré », « jugé par un agent » ou « jugé par le PO ». Les six verdicts ont chacun
  leur mot et leur couleur. La liste « À outiller » montre chaque action que la méthode publie avec
  sa seule phrase de mesure.
- [x] **Les métriques.** Chaque métrique montre son id, sa phrase en clair, sa sonde, sa couche, sa
  dernière valeur avec la fenêtre où elle a été comptée, et le nombre de promesses qui l'utilisent.
- [x] **Une ligne, une seule cible.** Une ligne de promesse ou d'« à outiller » ouvre la page de sa
  rétro. Une ligne de métrique ouvre la page Fichier de sa déclaration, qui montre le YAML en bloc de
  code. Le daemon ne lit un `.yml` que sous le dossier des métriques de la méthode. Dans la cloche, une
  alerte « promesse ratée » ou « promesse à juger » porte son mot et sa croix, et mène à sa rétro.
- [x] **Les états se disent en mots.** Sans relevé, la page dit que le mesureur n'a pas encore tourné,
  et ne montre aucune liste. Si la méthode ne répond pas, la page dit « indisponible », avec la raison.
  Une liste vide le dit en une phrase. Une capture que le mesureur n'a pas pu lire est nommée. Jamais
  un zéro ni un verdict inventé.
- [x] **Preuve avant/après.** Avant : le menu du projet vectorz, sans « Mesures ». Après : la page et
  ses deux sections sur le vrai dépôt, puis la page Fichier d'une métrique. Les tests de la vue, du
  daemon, de la lecture gardée, de la cloche et du carnet de tests passent.

## Comment vérifier

```bash
# 0. Un clone frais compile d'abord les paquets que le daemon importe.
pnpm build

# 1. La méthode publie ce que la page lit (les fiches B et C sont livrées).
ezk mesure show --json | jq '{releve, promesses: (.promesses | length), metriques: (.metriques | length), a_outiller: (.a_outiller | length)}'

# 2. Les tests du serveur, puis ceux de l'écran.
# (les tests du serveur se lancent depuis la racine : sa config vitest les inclut, celle du paquet non ;
#  `pnpm test -- <noms>` ignorerait les noms et lancerait toute la suite)
pnpm exec vitest run ezkMesureShowSource HttpServerMesures metricFileReader HttpServerFile alertCloser
pnpm --dir products/cop1/packages/web exec vitest run Mesures FileView FileBoard cartoTree AlertsBell Board.test
pnpm --dir products/cop1/packages/web typecheck

# 3. Le daemon relaie la même chose. Mission control est lancé par `pnpm cop1:dev` (daemon sur 4343).
curl -s http://127.0.0.1:4343/api/mesures/vectorz | jq '.state, (.mesures.promesses | length)'
# → "ok", puis le même nombre qu'à l'étape 1 (« loading » au premier appel : relance)
curl -s "http://127.0.0.1:4343/api/file/vectorz?path=products/mega-city/metrics/formatage-json-compte-rendu.yml&base=methode" | jq -r .text | head -3
# → les premières lignes du YAML de la métrique
curl -s "http://127.0.0.1:4343/api/file/vectorz?path=.vectorz/config.yml&base=projet" | jq .error
# → un refus : ce .yml n'est pas une déclaration de métrique
```

Puis, dans mission control : projet vectorz, menu « Mesures ». Les deux sections sont là. Un clic sur
une promesse ouvre sa rétro ; un clic sur une métrique ouvre son YAML. Prends les captures avant et
après, puis arrête l'instance (règle du projet « arrêter l'instance de preuve »). La cloche se prouve
par ses tests : sur vectorz, il se peut qu'aucune promesse ne soit encore ratée ni à juger.

- Captures avant / après dans `docs/pr-evidence/20261212140709423/` (projet vectorz, 2026-12-13) :
  - [avant : le menu du projet, sans « Mesures »](../../docs/pr-evidence/20261212140709423/menu-before.png)
  - [après : la page Mesures, ses promesses, sa liste « À outiller » et ses métriques](../../docs/pr-evidence/20261212140709423/mesures-after.png)
  - [après : la page Fichier d'une métrique, son YAML en bloc de code](../../docs/pr-evidence/20261212140709423/fichier-metrique-after.png)

## Données affichées et leur source

Les noms de champs suivent le contrat de la fiche B (son point 4). Sur écart, le contrat de la fiche B
gagne, et cette table se corrige.

| donnée affichée | commande et champ publiés | statut (publié / à publier / retiré) |
|---|---|---|
| date et contexte du dernier relevé | `ezk mesure show --json` → `releve.date`, `releve.contexte` ; `releve` vaut `null` sans relevé, et les listes sont alors vides | à publier (fiche B) |
| captures que le mesureur n'a pas pu lire | `ezk mesure show --json` → `captures_illisibles[]` | à publier (fiche B) |
| proposition d'une promesse | `ezk mesure show --json` → `promesses[].proposition` | à publier (fiche B) |
| rétro d'origine, cible de la ligne | `ezk mesure show --json` → `promesses[].capture` (le même chemin que `captures[].file` de `ezk retro captures --json`) et `promesses[].rang` | à publier (fiche B) |
| titre et date de la rétro, sous la proposition et dans le fil d'Ariane | `ezk retro captures --json` → `captures[].theme` et `captures[].date`, joints par `captures[].file` | publié |
| badge du verdict | `ezk mesure show --json` → `promesses[].verdict` : `pas-commencee`, `en-cours`, `tenue`, `ratee`, `sans-donnee`, `a-juger` | à publier (fiche B) |
| raison d'un « sans donnée » | `ezk mesure show --json` → `promesses[].sans_donnee` | à publier (fiche B) |
| valeur face au seuil | `ezk mesure show --json` → `promesses[].valeur` (`null` tant que rien n'est compté), `promesses[].seuil.max` ou `promesses[].seuil.min` | à publier (fiche B) |
| avancement de la fenêtre | `ezk mesure show --json` → `promesses[].fenetre.n`, `.horloge`, `.ecoule` (`null` si la fenêtre n'est pas ouverte) | à publier (fiche B) |
| départ | `ezk mesure show --json` → `promesses[].depart` (`decision` ou `{ livraison }`) et `promesses[].depart_date` (`null` si la fiche n'est pas livrée) | à publier (fiche B) |
| titre de la fiche de départ | `ezk backlog show --json` → `fiches[].title`, déjà relayé dans le board | publié |
| étiquette du juge, et sa raison | `ezk mesure show --json` → `promesses[].juge`, `promesses[].raison_juge` | à publier (fiche B) |
| liste « à outiller » | `ezk mesure show --json` → `a_outiller[].capture`, `.rang`, `.proposition`, `.mesure` | à publier (fiche B) |
| id, phrase et sonde d'une métrique | `ezk mesure show --json` → `metriques[].id`, `.en_clair`, `.sonde` | à publier (fiches A et B) |
| couche et fichier de déclaration | `ezk mesure show --json` → `metriques[].couche` (`methode` ; `projet` viendra avec la fiche H) et `metriques[].fichier`, relatif à la racine du dépôt de la méthode, comme `regles[].fichier` de `ezk law show --json` | à publier (fiche B) |
| dernière valeur d'une métrique | `ezk mesure show --json` → `metriques[].valeur` et `metriques[].fenetre` (depuis le relevé précédent), ou `metriques[].sans_donnee` | à publier (fiche B) |
| nombre de promesses d'une métrique | `ezk mesure show --json` → `metriques[].promesses` (les ids) ; l'écran montre leur nombre | à publier (fiche B) |
| contenu d'une déclaration | `GET /api/file/<projet>?path=<fichier>&base=methode` : lecture gardée du YAML | à publier (cette fiche, serveur) |
| alerte de la cloche : son type, sa phrase, sa raison, son jour, sa rétro | `ezk now --json` → `alertes[].type` (`promesse-ratee` ou `promesse-a-juger`), `.titre`, `.raison`, `.date`, `.fichier` | à publier (fiche C) |

## La planche à dessiner

Une page neuve dans la maquette, dans le style des pages Rétros et Règles. Le PO a validé ses
planches le 2026-12-12. Elles sont rangées sous le titre « Promesses mesurées » de la maquette :

- [la page remplie](https://claude.ai/artifact/Q6UFuLx4BoCon1CLNrmcTP#artboard-Mesures) ;
- [la même page, cloche ouverte](https://claude.ai/artifact/Q6UFuLx4BoCon1CLNrmcTP#artboard-MesuresCloche) :
  les deux alertes de promesse, dans la cloche existante ;
- [ses cinq états](https://claude.ai/artifact/Q6UFuLx4BoCon1CLNrmcTP#artboard-MesuresEtats) ;
- [la page Fichier d'une métrique](https://claude.ai/artifact/Q6UFuLx4BoCon1CLNrmcTP#artboard-FichierMetrique).

```text
Projets › vectorz › Mesures
Mesures (i)
[i] Dernier relevé : 2026-12-19 18:42 · contexte : cloture-mission-control-mesure
PROMESSES · 6                                                                          (i)
  Proposition                          Verdict          Valeur / seuil   Fenêtre            Départ                       Juge
  Le compte rendu JSON sort formaté    [pas commencée]  — / au plus 0    pas ouverte        à la livraison de « … »      mesuré
  Rétro du 2026-12-09 · proposition 1
  …
  À OUTILLER · 3
  Proposition                          Mesure écrite                                              [à outiller]
MÉTRIQUES · 7                                                                          (i)
  Métrique                       En clair                   Sonde   Couche   Dernière valeur                  Promesses
  formatage-json-compte-rendu    Commits de formatage du…   git     méthode  1, du 2026-12-12 au 2026-12-19   1
```

**L'en-tête.** Dans le menu du projet, « Mesures » se place entre « Rétros » et « Versions ». Fil
d'Ariane : Projets › vectorz › Mesures. Le titre « Mesures » porte un bouton « i » : « Source : ezk
mesure show --json. Mission control montre le dernier relevé du mesureur ; il ne calcule rien. »

**Le relevé.** Un bandeau d'information d'une ligne, sous le titre : la date et le contexte du dernier
relevé, tels que la méthode les publie.

**La section « Promesses ».** Une carte titrée « PROMESSES », avec son compte et son « i » (« Source :
ezk mesure show --json → promesses[] »). Un tableau, une ligne par promesse, six colonnes :

1. **Proposition.** La proposition en clair, coupée à deux lignes. Dessous, en petit gris : « Rétro du
   2026-12-09 · proposition 1 ».
2. **Verdict.** Un badge (table plus bas).
3. **Valeur / seuil.** « 1 / au plus 0 ». Sans valeur comptée : « — / au plus 0 ». Un seuil `min`
   s'écrit « au moins n ».
4. **Fenêtre.** « 3 sur 5 clôtures », « 12 sur 30 jours », ou « pas ouverte ».
5. **Départ.** « à la décision · depuis le 2026-12-02 », ou « à la livraison de “titre de la fiche” ·
   pas encore livrée ». La date est `depart_date`, telle que la méthode la publie : le lendemain de la
   décision, ou le jour de la livraison.
6. **Juge.** « mesuré », « jugé par un agent » ou « jugé par le PO ». Quand le juge n'est pas la
   sonde, sa raison s'écrit dessous, en petit gris, sur une ligne. Pas de bouton : la ligne garde une
   seule cible.

Toute la ligne s'ouvre au clic et mène à la rétro. Aucun lien dans la ligne.

| verdict publié | mot du badge | couleur (pastille de la maquette) |
|---|---|---|
| `tenue` | tenue | vert (`ok`) |
| `ratee` | ratée | rouge (`crit`) |
| `en-cours` | en cours | bleu (`rev`) |
| `pas-commencee` | pas commencée | gris (`idea`) |
| `sans-donnee` | sans donnée | bord ambre en pointillé sur fond blanc (`pub`) : une absence, pas un échec. La raison s'écrit sous le badge. La maquette déclare ce style sans l'employer encore ; `board.css` ne l'a pas : le build l'y ajoute. |
| `a-juger` | à juger | ambre (`warn`) |

**La liste « À outiller ».** Dans la même carte, sous le tableau, un sous-titre « À OUTILLER » avec
son compte. Une ligne par action de `a_outiller[]`. Trois colonnes : la proposition
(comme plus haut, avec « Rétro du … · proposition N »), la mesure écrite en italique, et « État », qui
porte un badge gris « à outiller ». La ligne mène à la rétro.

**La section « Métriques ».** Une carte titrée « MÉTRIQUES », avec son compte et son « i » (« Source :
ezk mesure show --json → metriques[] »). Six colonnes :

1. **Métrique.** L'id, en police à chasse fixe.
2. **En clair.** La phrase de la déclaration.
3. **Sonde.** Une pastille neutre : `git`, `fichiers`, `transcripts`…
4. **Couche.** « méthode » ou « projet ».
5. **Dernière valeur.** « 1, du 2026-12-12 au 2026-12-19 » : la valeur, et la fenêtre que la méthode
   publie avec elle, depuis le relevé précédent. Ou « sans donnée : raison ».
6. **Promesses.** Un nombre.

La ligne mène à la page Fichier de la déclaration.

**La cloche.** Dans la cloche existante, deux alertes d'exemple, chacune sous son intertitre :
« Promesses ratées », avec « 1 pour un maximum de 0 », et « Promesses à juger », avec la raison du
juge. Chacune porte sa croix, et mène à la page de sa rétro, comme « rétro à décider ».

**Les états** (une planche à part, cinq vignettes) :

- **Aucun relevé.** Le bandeau dit : « Aucun relevé : le mesureur n'a pas encore tourné. Il tourne à
  chaque clôture de sprint. » Une aide montre la commande `ezk mesure check --write`. Aucune liste ne
  s'affiche : sans relevé, la méthode n'en publie pas.
- **Indisponible.** La carte grise habituelle, seule sur la page, avec la raison. Exemple : la méthode
  installée ne connaît pas encore `ezk mesure`.
- **Capture illisible.** Sous le bandeau, une ligne : « 1 capture illisible : ses promesses
  n'apparaissent pas », avec le nom du fichier.
- **Promesses vides.** « Aucune promesse chiffrée : aucune proposition de rétro n'en porte encore. »
- **À outiller vide, métriques vides.** « Rien à outiller : chaque mesure de rétro a sa promesse. »
  Puis « Aucune métrique déclarée. »

**La page Fichier d'une métrique.** La page Fichier existante, ouverte sur
`products/mega-city/metrics/formatage-json-compte-rendu.yml`. Fil d'Ariane : Projets › vectorz ›
Mesures › le nom du fichier. Le YAML s'affiche en bloc de code, en police à chasse fixe, sans mise en
forme.

**Données d'exemple.** Les propositions viennent des vraies rétros, en texte raccourci. Les verdicts,
valeurs et dates sont inventés pour dessiner les six badges : ce ne sont pas des mesures. Ils suivent
les règles de la fiche B : « à juger » n'arrive qu'à la fenêtre close.

| proposition (rétro · rang) | verdict | valeur / seuil | fenêtre | départ | juge |
|---|---|---|---|---|---|
| Le compte rendu JSON de clôture sort déjà formaté (2026-12-09 · 1) | pas commencée | — / au plus 0 | pas ouverte | à la livraison de « Le compte rendu JSON d'une clôture de sprint sort déjà formaté pour le lint » · pas encore livrée | mesuré |
| Une revue se range toujours sous le numéro de sa fiche (2026-12-09 · 2) | en cours | 0 / au plus 0 | 2 sur 5 clôtures | à la livraison · depuis le 2026-12-15 | mesuré |
| L'intégration d'une story garde la branche de session (2026-12-09 · 3) | ratée | 1 / au plus 0 | 2 sur 5 clôtures | à la livraison · depuis le 2026-12-14 | mesuré |
| Plus d'annonce « LOCAL-FAILED » à tort (2026-12-09 · 4) | tenue | 0 / au plus 0 | 5 sur 5 clôtures | à la livraison · depuis le 2026-12-10 | mesuré |
| Un run ouvre le sprint avant de lancer un développeur (2026-12-01 · 2) | sans donnée : aucun lancement de ezk-dev dans la fenêtre | — / au plus 0 | 5 sur 5 clôtures | à la décision · depuis le 2026-12-02 | mesuré |
| Deux runs ne construisent pas en même temps (2026-12-01 · 3) | à juger | 2 / au plus 0 | 5 sur 5 clôtures | à la décision · depuis le 2026-12-02 | jugé par un agent |

Sous « jugé par un agent », la raison vient de la fiche G : dire si la charge d'un autre run a causé
un dépassement de délai demande un jugement. La valeur 2 ne rend pas « ratée » : quand le juge est un
agent, elle s'affiche pour information, comme le veut la fiche B.

À outiller, trois actions : les propositions 1 et 4 du 2026-12-01, et la proposition 5 du 2026-12-09.
Elles restent « à outiller » pour le dessin seulement : la fiche G leur donne aussi une promesse, et la
liste sera alors vide.

Métriques, sept : une par promesse, plus une sans promesse. Toutes sont de la couche méthode.

| métrique | sonde | dernière valeur | promesses |
|---|---|---|---|
| `formatage-json-compte-rendu` | `git` | 1, du 2026-12-12 au 2026-12-19 | 1 |
| `revue-dans-mauvais-dossier` | `fichiers` | 0, du 2026-12-12 au 2026-12-19 | 1 |
| `branche-de-session-recreee` | `transcripts` | 1, du 2026-12-12 au 2026-12-19 | 1 |
| `annonce-local-failed` | `transcripts` | 0, du 2026-12-12 au 2026-12-19 | 1 |
| `developpeur-hors-sprint` | `transcripts` | sans donnée : aucun lancement de ezk-dev dans la fenêtre | 1 |
| `delai-de-test-depasse` | `transcripts` | 2, du 2026-12-12 au 2026-12-19 | 1 |
| `tuyau-sans-pipefail` | `transcripts` | 2, du 2026-12-12 au 2026-12-19 | 0 |

Les ids et les sondes viennent des fiches A, F et G. Les valeurs sont inventées. Trois phrases en
clair sont écrites pour le dessin : celles de `revue-dans-mauvais-dossier`,
`branche-de-session-recreee` et `annonce-local-failed`.

## Glossaire

- **promesse** — la mesure chiffrée d'une proposition de rétro : une métrique, un seuil, une fenêtre,
  un point de départ et un juge. Elle vit dans le champ `promesse:` d'une capture de rétro.
- **métrique** — ce qu'on compte. Elle se déclare dans un fichier YAML et nomme sa sonde.
- **sonde** — le code qui compte, dans une source : les commits git, les fichiers, les transcripts…
- **mesureur** — la commande `ezk mesure check`. Elle calcule le verdict de chaque promesse et écrit
  un relevé.
- **relevé** — un fichier daté du dossier `docs/mesures/`, écrit par le mesureur, jamais réécrit.
- **verdict** — le résultat d'une promesse : pas commencée, en cours, tenue, ratée, sans donnée, à
  juger.
- **juge** — qui rend le verdict : la sonde (« mesuré »), un agent, ou le PO.
- **couche** — où vit une métrique : le catalogue de la méthode, ou le dossier `.vectorz/` du projet.
- **à outiller** — une proposition qui a sa phrase de mesure, mais pas encore de promesse chiffrée.
  La méthode la publie dans `a_outiller[]` ; une proposition écartée n'y figure pas.
- **daemon** — le serveur local de mission control. Il lance les commandes `ezk … --json` et relaie
  leur sortie à l'écran.
- **lecture gardée** — la route du daemon qui lit un fichier du dépôt pour l'écran. Elle refuse tout
  chemin hors des dossiers et des types de fichier permis.
- **cloche** — la liste d'alertes de mission control, publiée par `ezk now --json`.
- **carnet de tests** — le fichier `.vectorz/carto/mission-control.yml` : un écran par vue, avec les
  actions à tester.
- **maquette** — l'artefact claude.ai où chaque écran est dessiné, puis validé par le PO, avant d'être
  construit. Une **planche** est le dessin d'un écran dans la maquette.
- **fiches A à K** — les fiches de l'objectif « Les promesses de la méthode se mesurent », dans
  l'ordre de leur numéro. Cette fiche-ci est la D. Celles qu'elle cite :
  - A : [Une métrique se déclare, et sa sonde se prouve par un cas rouge](20261212140709101_metrique-declaree-prouvee-par-cas-rouge.md) ;
  - B : [Une promesse de rétro porte sa métrique, et le mesureur rend son verdict](20261212140709207_promesse-de-retro-et-verdict.md) ;
  - C : [La clôture de sprint lance le mesureur, et une promesse ratée sonne la cloche](20261212140709314_mesure-a-la-cloture-et-cloche.md) ;
  - E : [Les pages Rétro et Règle montrent le verdict à côté de la mesure](../20261212140709528_verdict-a-cote-de-la-mesure.md) ;
  - F : [La sonde transcripts compte les commandes vraiment lancées par les agents](../20261212140709636_sonde-transcripts.md) ;
  - G : [Les sondes du travail de sprint, et la conversion des promesses restantes](../20261212140709747_sondes-du-travail-de-sprint.md) ;
  - H : [Un projet déclare ses métriques, et une métrique en compose d'autres](../20261212140709935_couche-projet-composition-metriques.md).

## Notes / décisions

- **Origine.** ADR-091, section 8 : exigence du PO du 2026-12-12. Règles d'écran du PO : une ligne
  cliquable mène à une seule cible ; mission control n'invente aucune donnée (ADR-086) ; un « non
  publié » se dit en mots, jamais par un zéro. Maquette d'abord : décision du PO du 17 novembre, pour
  tout écran nouveau.
- **Dépend de** [Une promesse de rétro porte sa métrique, et le mesureur rend son verdict](20261212140709207_promesse-de-retro-et-verdict.md) :
  elle publie `ezk mesure show --json`. Dépend aussi de
  [La clôture de sprint lance le mesureur, et une promesse ratée sonne la cloche](20261212140709314_mesure-a-la-cloture-et-cloche.md) :
  elle publie les deux alertes de la cloche. Les métriques viennent de
  [Une métrique se déclare, et sa sonde se prouve par un cas rouge](20261212140709101_metrique-declaree-prouvee-par-cas-rouge.md).
  [Les pages Rétro et Règle montrent le verdict à côté de la mesure](../20261212140709528_verdict-a-cote-de-la-mesure.md)
  réutilise la lecture et les badges de cette page.
- **Fait vérifié : un YAML ne se lit pas aujourd'hui.** `markdownFileReader.ts` n'accepte que `.md`
  (`extensions: ['.md']`, refus `pas_markdown`). Sans le troisième type de fichier, la ligne d'une
  métrique mènerait à un refus.
- **Fait vérifié : l'écran ne recompose aucun chemin.** `now-contract.ts` forme l'id d'une alerte
  `proposition-retro` avec le chemin entier de la capture, extension comprise :
  `docs/captures/2026-10-31-retro-premiere.md#2` (`products/mega-city/contracts/now-show/v1/example.json`).
  La fiche B donne la même forme à l'id d'une promesse. Elle publie aussi `capture` et `rang` à part :
  l'écran lit ces deux champs, et ne découpe jamais un id.
- **Partage avec la fiche C : la cloche.** `ezkNowSource.ts` refuse tout type hors de sa liste
  `ALERT_TYPES` (« type … inconnu ») : toute la cloche tomberait. La fiche C étend cette liste avec ses
  deux types. Elle confie le reste à cette fiche : le mot (`ALERT_WORD`), l'intertitre (`GROUPS`), la
  cible (`alertTarget`) et la croix (`alertCloser.ts`). Un clic mène à la rétro, comme le dit la
  fiche C. Sans ces touches, une alerte de promesse s'affiche sous son nom brut, dans « Autres
  alertes », sans croix ni cible (`AlertsBell.tsx`).
- **Fait : le contrat.** La fiche B range le contrat de `ezk mesure show --json` sous
  `products/mega-city/contracts/mesure-show/v1/` (schéma et exemple), comme `law-show` et `now-show`.
  Le test du daemon traduit cet exemple, comme `ezkLawSource.test.ts` traduit celui de `law-show`.
- **Fait : sans relevé, aucune liste.** La fiche B publie `releve: null` et des listes vides. Avant le
  premier relevé, la page ne montre donc ni promesse ni « à outiller » : elle le dit en une phrase.
- **Fait : la dernière valeur d'une métrique.** La fiche B la publie avec sa fenêtre : ce que la
  métrique a vu depuis le relevé précédent. L'écran montre toujours les deux ensemble.
- **La couche projet attend la fiche H.** La fiche B ne publie que `couche: methode`. La lecture gardée
  n'ouvre donc que le dossier des métriques de la méthode. `.vectorz/metrics/` s'ouvrira avec
  [Un projet déclare ses métriques, et une métrique en compose d'autres](../20261212140709935_couche-projet-composition-metriques.md),
  avec ses premières métriques : un dossier lisible de plus se confine au moment où il sert.
- **Hors périmètre.** L'historique des relevés : la page montre le dernier, comme `ezk mesure show`.
  Les preuves d'une valeur (`preuves[]`). Modifier une promesse depuis l'écran : une promesse change
  par une rétro.
- **Taille.** 6 critères, deux surfaces : l'écran et le serveur de mission control. La commande vient
  des fiches B et C. La cloche reste dans ces deux surfaces : quatre listes à compléter.
- **Priorité P1.** C'est l'exigence que le PO a posée le jour de l'ADR.
