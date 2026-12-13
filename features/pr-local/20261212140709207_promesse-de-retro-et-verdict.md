> 🗎 Rendu de la fiche [features/20261212140709207_promesse-de-retro-et-verdict.md](../done/20261212140709207_promesse-de-retro-et-verdict.md)

# 20261212140709207 — Une promesse de rétro porte sa métrique, et le mesureur rend son verdict

**En clair.** Neuf décisions de rétro disent en une phrase comment on saura qu'elles ont marché, mais
seule la mémoire du PO le vérifie. Cette fiche ajoute, à côté de la phrase, un champ `promesse:` que
la machine lit : une métrique, un seuil, une fenêtre et un point de départ. Le mesureur rend alors un
verdict par promesse, et le range dans un relevé daté que personne ne réécrit.

**Si tu arrives frais.** Une rétro laisse une capture, `docs/captures/<date>-retro-<sujet>.md`. Son
en-tête YAML liste les propositions dans `actions:`. Ce format est lu par
`products/mega-city/src/core/retro-capture.ts`. Chaque action porte déjà `mesure:`, une phrase. Les
métriques viennent de la fiche
[Une métrique se déclare, et sa sonde se prouve par un cas rouge](../done/20261212140709101_metrique-declaree-prouvee-par-cas-rouge.md).
Les mots sont définis dans le glossaire, en bas. Plus bas, un chemin qui commence par `src/`, `bin/`,
`skills/` ou `contracts/` part de `products/mega-city/`.

```text
capture de rétro                      mesureur                      journal
action ── mesure: « 0 … sur 5 … »     ezk mesure check --write ───► docs/mesures/<date>-<heure>-<contexte>.json
      └── promesse: métrique,         sonde → valeur → verdict      un fichier par relevé, jamais réécrit
          seuil, fenêtre, départ                                            │
                                      ezk mesure show [--json] ◄────────────┘
                                      lit le dernier relevé, ne recalcule rien
```

## Contexte / Problème

- **Neuf promesses en prose, aucun verdict.** Vérifié le 2026-12-12 par
  `ezk --root . retro captures --json` : 67 captures lisibles, et 9 actions qui portent une phrase
  `mesure:`, toutes retenues par le PO. Quatre viennent de la rétro du 2026-12-01
  ([capture](../../docs/captures/2026-12-01-retro-run-donnees-justes.md)). Cinq viennent de celle du
  2026-12-09 ([capture](../../docs/captures/2026-12-09-retro-run-process-et-regles.md)). Aucune commande
  ne les calcule.
- **Le suivi se fait de mémoire.** La rétro du 2026-12-09 déclare « a tenu » trois règles du
  1er décembre, sur le souvenir d'un seul run. Deux de leurs mesures parlent pourtant de cinq runs.
- **Un symptôme n'est pas un échec tant que la promesse n'a pas commencé.** La rétro du 2026-12-09
  promet « 0 lint rouge dû au JSON du compte rendu ». Git montre un commit de formatage le 2026-12-10,
  `ccbaa174`, et un autre le 2026-12-12, `7b3ea961`. Mais la fiche qui corrige,
  [Le compte rendu JSON d'une clôture de sprint sort déjà formaté pour le lint](../20261209213344236_compte-rendu-de-sprint-sort-formate.md),
  n'est pas livrée. Un verdict doit donc savoir quand une promesse commence.
- **Le PO ne veut plus arbitrer.** L'[ADR-091](../../docs/adr/ADR-091-les-promesses-de-la-methode-se-mesurent.md),
  ratifié le 2026-12-12, fait mesurer chaque promesse par un outil de la méthode. Le PO ne juge que ce
  qu'aucun outil ne mesure. Il veut aussi voir les mesures dans mission control (point 8). Mission
  control n'a encore aucun canal pour les lire.

## Valeur

- **Pour le PO.** Chaque promesse a un verdict en mots, une valeur face au seuil, et ses preuves. Il
  ne juge que ce qui est marqué « à juger ».
- **Pour la rétro.** Elle part de faits, plus de souvenirs. Le branchement est la fiche
  [La clôture de sprint lance le mesureur, et une promesse ratée sonne la cloche](../done/20261212140709314_mesure-a-la-cloture-et-cloche.md).
- **Pour mission control.** Un contrat versionné à afficher, sans rien calculer. Deux fiches le lisent :
  [Mission control montre les promesses et les métriques en place](../done/20261212140709423_mission-control-page-mesures.md)
  et [Les pages Rétro et Règle montrent le verdict à côté de la mesure](../20261212140709528_verdict-a-cote-de-la-mesure.md).
- **Pour la confiance.** Le journal garde chaque relevé. Un verdict ne se réécrit pas après coup.

## Proposition

**1. Le champ `promesse:`.** Il est facultatif. Il se pose à côté de `mesure:`, dans une action de la
capture :

```yaml
  - proposition: "Le compte rendu JSON que la clôture de sprint écrit sort déjà formaté…"
    kind: feature
    by: [qualite, dev]
    mesure: "Sur les 5 prochaines clôtures de sprint, 0 lint rouge dû au JSON du compte rendu."
    promesse:
      metrique: formatage-json-compte-rendu
      seuil: { max: 0 }
      fenetre: { n: 5, horloge: clotures }
      depart: { livraison: "20261209213344236" }
      juge: sonde
    status: ✅
```

`parseRetroCapture` vérifie la forme :

| champ | règle |
|---|---|
| `promesse` | seulement si `mesure` est une phrase non vide |
| `metrique` | l'id d'une métrique ; obligatoire si le juge est `sonde` |
| `seuil` | `{ max: n }` ou `{ min: n }`, avec n entier, positif ou nul ; obligatoire si le juge est `sonde` |
| `fenetre` | `{ n, horloge }` : n entier positif ; horloge `clotures` ou `jours` |
| `depart` | `decision`, ou `{ livraison: "<id de fiche>" }` |
| `juge` | `sonde`, `agent` ou `po` |
| `raison_juge` | obligatoire si le juge n'est pas `sonde` |

Une promesse mal formée rend la capture illisible, comme toute erreur de forme aujourd'hui.
`ezk retro captures --check` vérifie en plus, au bord, que la métrique existe au catalogue et que la
fiche de départ existe au backlog. Il vérifie déjà de la même façon les slugs de `sprints:`.
`ezk retro captures --json` publie le champ. Le gabarit `skills/ezk-retro/references/capture-template.md`
le décrit. `ezk retro decide` le garde intact : il n'édite que trois champs, à leur place, et laisse le
reste du fichier identique à l'octet près.

**2. Le départ et les horloges.**

- Départ `decision` : le lendemain de la date de décision de l'action, à 0 h, heure locale. Une
  décision n'a pas d'heure, et les symptômes du jour même l'ont souvent motivée.
- Départ `livraison` : l'instant du commit qui range la fiche dans `features/done/`. Tant que la fiche
  n'est pas livrée, la promesse n'a pas commencé. La lecture de cette date existe déjà :
  `parseShipDates`, dans `src/sprint-metrics/adapters/repoSource.ts`.
- Une action encore en attente, `⏳`, n'a pas commencé. Une action écartée, `❌`, n'est pas mesurée.
- Dans les deux horloges, la fenêtre s'ouvre au départ. La sonde compte du départ à la fermeture.
- Horloge `jours` : la fenêtre se ferme n jours après le départ.
- Horloge `clotures` : une clôture est un compte rendu JSON de `docs/sprints/`, nommé
  `AAAA-MM-JJ-sprint-<slug>.json`, et daté par son champ `generatedAt`. Le lecteur `sprintReports`, dans
  `src/io/sprint-reports.ts`, lit déjà chaque compte rendu avec son JSON. La fenêtre couvre les n
  clôtures qui suivent le départ. Le symptôme d'une clôture se
  voit juste après elle, par exemple un commit de formatage. La fenêtre se ferme donc à la clôture
  d'après, la (n+1)-ième après le départ.

```text
départ     c1        c2        c3        c4        c5        c6
  │────────│─────────│─────────│─────────│─────────│─────────│
  ◄──────────── la sonde compte du départ jusqu'à c6 ─────────►
  c1 à c5 : les 5 clôtures promises.
  c6 ferme la fenêtre : le symptôme de c5 tombe entre c5 et c6.
```

L'avancement, `fenetre.ecoule`, compte les clôtures passées depuis le départ, ou les jours pour
l'horloge `jours`. Il s'arrête à n. Il vaut `null` avant le départ. Entre c5 et c6, il vaut donc 5,
et la fenêtre reste ouverte jusqu'à c6.

**3. Les six verdicts.** Le mesureur les essaie dans cet ordre :

| ordre | verdict | quand |
|---|---|---|
| 1 | `pas-commencee` | le départ n'est pas atteint : action en attente, ou fiche de départ pas encore livrée |
| 2 | `en-cours`, puis `a-juger` | le juge est `agent` ou `po` : `en-cours` tant que la fenêtre court, `a-juger` quand elle est close. Une valeur, si une métrique est donnée, s'affiche pour information |
| 3 | `sans-donnee` | la métrique manque au catalogue, ou la sonde n'a pas pu lire sa source. Jamais un zéro |
| 4 | `ratee` | seuil `max` : dès que la valeur le dépasse, même avant la fin de la fenêtre. Seuil `min` : à la fermeture, si la valeur reste dessous |
| 5 | `tenue` | à la fermeture de la fenêtre, si le seuil a tenu |
| 6 | `en-cours` | sinon : la fenêtre court, et le seuil tient pour l'instant |

Avant tout, une fiche de départ inconnue, ou remplacée sans livraison, rend `sans-donnee` : la
promesse ne commencera jamais.

**Un verdict tombé ne bouge plus.** `tenue` et `ratee` sont définitifs. `check` relit le dernier relevé
et les reporte, avec leur valeur, leurs preuves et leur jour, `tombe_le`. Le jour d'un `a-juger` se
reporte aussi. Le report vaut tant que la promesse n'a pas changé dans la capture. Deux raisons. Une
sonde d'état peut voir le symptôme disparaître après coup : la promesse reste ratée. Une source peut
disparaître : le verdict acquis reste. Ajuster une promesse ratée, c'est une nouvelle action, avec une
nouvelle promesse, décidée en rétro.

**4. `ezk mesure check [--write] [--contexte <mot>]`.** La commande calcule toutes les promesses et
imprime leurs verdicts en mots. Avec `--write`, elle écrit un relevé
`docs/mesures/<AAAA-MM-JJ>-<HHMMSS>-<contexte>.json`, à l'heure locale. `--contexte` vaut `manuel` par
défaut, en minuscules et tirets. Un relevé n'est jamais réécrit : si le fichier existe déjà, rien
n'est écrit, et la commande sort avec le code 1. Le relevé garde des nombres et des références de
preuves, jamais du texte de transcript. Il contient :

- `schema_version`, et `releve` : `{ date, contexte }` ;
- `promesses[]` : `id`, `capture`, `rang`, `proposition`, `mesure`, `metrique`, `seuil`,
  `fenetre` : `{ n, horloge, ecoule }`, `depart`, `depart_date`, `juge`, `raison_juge`, `verdict`,
  `valeur`, `preuves`, `sans_donnee`, `tombe_le` ;
- `metriques[]` : `id`, `en_clair`, `sonde`, `couche`, `fichier`, `promesses` (leurs ids), et ce que la
  métrique a vu depuis le relevé précédent : `valeur` et `preuves`, ou `sans_donnee`. Sa `fenetre` a
  une autre forme que celle d'une promesse : `{ depuis, jusqu_a }`, comme `ezk mesure run --json`. Sans
  relevé précédent, `depuis` vaut `null` : la fenêtre couvre tout l'historique ;
- `a_outiller[]` : `id`, `capture`, `rang`, `proposition` et `mesure` de chaque action non écartée qui
  a une phrase `mesure:` sans `promesse:` ;
- `captures_illisibles[]` : les captures que le mesureur n'a pas pu lire. Leurs promesses ne
  disparaissent pas en silence.

L'`id` d'une promesse est `<chemin de la capture>#<rang>`, comme l'id des alertes `proposition-retro`.
`couche` vaut `methode`. `fichier` est relatif à la racine du dépôt de la méthode, comme
`regles[].fichier` de `ezk law show --json`. Codes de sortie : 0 quels que soient les verdicts ; 1 si le
calcul ou l'écriture est impossible ; 2 pour une erreur d'usage.

**5. `ezk mesure show [--json]`.** La commande lit le dernier relevé, par ordre de nom, sans rien
recalculer. En texte, elle imprime la date du relevé, une ligne par promesse, puis les mesures à
outiller. En `--json`, elle imprime le relevé tel quel. Sans relevé, `releve` vaut `null`, les listes
sont vides, et le texte dit « aucun relevé : lance `ezk mesure check --write` ». Un relevé illisible
donne le code 1, et le message nomme le fichier.

Le contrat `products/mega-city/contracts/mesure-show/v1/`, schéma et exemple, est généré depuis le
schéma zod par `pnpm --dir products/mega-city board:contract --write`, comme
`products/mega-city/contracts/now-show/v1/`. L'exemple sort
de la fixture des contrats, dans `src/io/contract-files.ts`. Elle reçoit un relevé qui montre les six
verdicts. La règle de version est celle des autres contrats : `schema_version` monte quand un champ
disparaît ou change de sens, jamais pour un champ ajouté.

`check` et `show` entrent dans `products/mega-city/ezk-manifest.yml`, au domaine `mesure`. Comme
`run`, les deux portent `project: true`. `check` y est déclaré `writes: true`.

**6. Les deux premières promesses.** Les actions 1 et 2 de la capture du 2026-12-09 reçoivent leur
champ `promesse:`.

| action | métrique | seuil | fenêtre | départ |
|---|---|---|---|---|
| 1, le JSON du compte rendu | `formatage-json-compte-rendu` | `max: 0` | 5 clôtures | livraison de la fiche [du compte rendu formaté](../20261209213344236_compte-rendu-de-sprint-sort-formate.md) |
| 2, le dossier des revues | `revue-dans-mauvais-dossier` | `max: 0` | 5 clôtures | livraison de la fiche [de la revue bien rangée](../20261209213344327_revue-rangee-sous-le-numero-de-sa-fiche.md) |

L'action 2 dit « sur les 5 prochaines revues ». Aucune trace ne compte les revues comme une horloge.
Elle se convertit en 5 clôtures : chaque sprint livre au moins une story, et chaque story passe une
revue adverse, enregistrée par `ezk review emit`. Les sept autres phrases de mesure restent « à
outiller ». D'autres fiches de la milestone les convertissent.

**Ce qui ne change pas.** La clôture de sprint, la rétro et la cloche : c'est la fiche suivante.
Mission control ignore le nouveau champ de `ezk retro captures --json` : son lecteur,
`ezkRetroCapturesSource.ts`, ne garde que les champs qu'il connaît.

## Critères d'acceptation

- [x] **Une promesse se déclare dans la capture.** `parseRetroCapture` accepte le champ `promesse:`.
  Il refuse chaque forme interdite du tableau, en nommant l'action et le champ. `ezk retro captures
  --check` refuse en plus une métrique absente du catalogue et une fiche de départ inconnue. `--json`
  publie le champ, et le gabarit de capture le décrit. `ezk retro decide` laisse une promesse intacte.
- [x] **Le départ et l'horloge suivent les règles.** Des tests du cœur couvrent : le départ au
  lendemain d'une décision ; le départ à la livraison, et l'attente avant elle ; l'action en attente ;
  la fenêtre en jours ; la fenêtre en clôtures, qui s'ouvre au départ et se ferme à la (n+1)-ième
  clôture ; l'avancement `ecoule`.
- [x] **Les six verdicts tombent au bon moment.** Des tests du cœur couvrent chaque verdict. « Ratée »
  tombe avant la fin de la fenêtre pour un seuil `max`. « Tenue » ne tombe qu'à la fermeture. « À
  juger » vaut pour les juges `agent` et `po`. « Sans donnée » remplace tout zéro faute de source. Un
  verdict tombé au relevé précédent est reporté tel quel, tant que la promesse n'a pas changé.
- [x] **`ezk mesure check` écrit un relevé immuable.** Avec `--write`, il écrit
  `docs/mesures/<date>-<heure>-<contexte>.json`, conforme au schéma. Il ne réécrit jamais un relevé
  existant. Sans `--write`, il n'écrit rien. Ses codes de sortie sont 0, 1 et 2, comme dit plus haut.
- [x] **`ezk mesure show` lit sans recalculer.** Il rend le dernier relevé ; sans relevé, il rend
  `releve: null` et des listes vides, avec une phrase. Le contrat `contracts/mesure-show/v1/` est rangé
  et à jour. `ezk help mesure` liste `check` et `show`, et les tests du manifeste les comptent.
- [x] **Les deux premières promesses sont converties.** Sur vectorz, les actions 1 et 2 de la capture
  du 2026-12-09 portent leur promesse, et `retro captures --check` les accepte. `ezk mesure check` les
  rend « pas commencée », puisque leurs fiches ne sont pas livrées. Il liste les autres phrases de
  mesure « à outiller » : 7 au 2026-12-12.

## Comment vérifier

```bash
pnpm --dir products/mega-city test -- retro-capture retro-decide mesure ezk-manifest
ezk --root . retro captures --check docs/captures/2026-12-09-retro-run-process-et-regles.md; echo "EXIT=$?"
# → EXIT=0

t=$(mktemp -d)
ezk --root . retro captures --json > "$t/captures.json"; echo "EXIT=$?"
jq '[.captures[].actions[] | select(.promesse)] | length' "$t/captures.json"
# → 2

ezk --root . mesure check
# → deux promesses « pas commencée », puis les mesures « à outiller »
#   (vrai tant que les deux fiches de correction ne sont pas livrées)
ezk --root . mesure check --write --contexte essai; echo "EXIT=$?"
ezk --root . mesure show --json > "$t/show.json"; echo "EXIT=$?"
jq '.releve.contexte, [.promesses[].verdict], (.a_outiller | length)' "$t/show.json"
# → "essai", ["pas-commencee","pas-commencee"], 7 (le compte du 2026-12-12)
rm docs/mesures/*-essai.json   # le relevé d'essai ne se committe pas

pnpm --dir products/mega-city board:contract; echo "EXIT=$?"
# → les contrats rangés sont à jour, EXIT=0
```

## Glossaire

- **promesse** — la mesure chiffrée d'une décision de rétro : une métrique, un seuil, une fenêtre, un
  départ et un juge.
- **seuil** — la limite à tenir : au plus n (`max`), ou au moins n (`min`).
- **fenêtre** — la durée de la promesse, en jours ou en clôtures.
- **clôture** — la fin d'un sprint. Elle laisse un compte rendu, `docs/sprints/<date>-sprint-<slug>.json`.
- **départ** — le moment où la promesse commence : le lendemain de la décision, ou la livraison d'une
  fiche.
- **juge** — qui rend le verdict : la sonde, et c'est « mesuré » ; un agent ; ou le PO.
- **verdict** — l'état d'une promesse : pas commencée, en cours, tenue, ratée, sans donnée, à juger.
- **relevé** — un fichier JSON de `docs/mesures/`, écrit à un instant donné, avec tous les verdicts.
  Il n'est jamais réécrit.
- **à outiller** — une action qui a une phrase de mesure, mais pas encore de promesse.
- **capture** — le compte rendu d'une rétro, dans `docs/captures/`.
- **sonde** — un petit programme qui compte dans une source, par exemple git, et rend ses preuves.
- **métrique** — une sonde réglée pour un symptôme précis, déclarée dans un fichier YAML.
- **mesureur** — l'outil de la méthode qui calcule les mesures. On le lance par `ezk mesure`.
- **contrat** — la forme publiée d'une sortie `--json`, avec son schéma et un exemple. Mission control
  ne lit une donnée qu'à travers lui.
- **run** — une suite de sprints menée d'affilée par un agent, souvent la nuit.
- **milestone** — un groupe de fiches qui servent le même but, ici `promesses-mesurees`.
- **pilote** — la session qui conduit la milestone et tranche les questions laissées au build.

## Notes / décisions

- **Précision : l'id d'une promesse garde le chemin complet.** Le modèle de la milestone écrit
  `<nom du fichier de capture sans .md>#<rang>`, « le schéma des alertes `proposition-retro` ». Le code
  dit autre chose. `retroAlerts`, dans `src/core/now-contract.ts` à la ligne 185, forme l'id avec
  `capture.file`, le chemin complet. L'exemple du contrat porte ainsi
  `"docs/captures/2026-10-31-retro-premiere.md#2"`, dans `contracts/now-show/v1/example.json` à la
  ligne 42. Cette fiche suit le code : une promesse et son alerte de cloche ont le même id, et
  `ezk now close` les reconnaît de la même façon. La forme courte reste permise dans la prose.
- **Précision : où finit une fenêtre en clôtures.** Le modèle dit « les comptes rendus datés après le
  départ », sans dire où la fenêtre finit. Or le symptôme d'une clôture se voit souvent après elle. Le
  compte rendu du sprint 108 est daté de 22 h 18 min 30 s, heure locale. Son commit de formatage,
  `1ba78c14`, suit 18 secondes plus tard. Une fenêtre close à la cinquième clôture laisserait filer le
  cinquième compte rendu. La fermer à la clôture d'après couvre les cinq.
- **Précision : `metrique` et `seuil` sont facultatifs pour un juge `agent` ou `po`.** Le modèle les
  liste sans le dire. Une promesse que seul le PO peut juger n'a souvent pas de métrique.
- **Précision : le départ d'une décision est son lendemain.** Les captures n'ont qu'une date de
  décision, sans heure.
- **Trou à placer : le verdict du PO.** Une promesse `juge: po` reste « à juger » : rien n'enregistre
  encore la parole du PO. La fiche
  [Le juge agent rend un verdict cité et vérifié](../20261212140710047_juge-agent-verdict-cite.md) prévoit
  `ezk mesure judge` pour un agent. La même commande pourrait recevoir le verdict du PO, « sur
  l'honneur », comme le veut l'arbitrage 5 de l'ADR-091. À trancher par le pilote.
- **Le glossaire de la méthode.** `products/mega-city/method/glossaire.yml` n'a pas encore les mots
  sonde, métrique, promesse ni verdict. La page Mesures en aura besoin pour ses boutons « i ».
- **Le dossier est fixe.** `docs/mesures/` ne bouge pas avec la config `scrum:`, comme `docs/sprints/`
  (`SPRINTS_DIR`, dans `src/io/sprint-reports.ts`).
- **Deux relevés dans la même seconde.** Avec le même contexte, le second est refusé, code 1. C'est
  voulu : un relevé ne s'écrase jamais.
- **L'ancien contrat.** Cette fiche reprend une part de
  [Contrat d'améliorabilité v0.1 — texte, registre des surfaces, kit émetteur, extension ezk-backlog, première boucle fermée (MVP B)](../done/0165-contrat-ameliorabilite-v01-mvp-b.md).
  Elle répond à la question « un registre ou deux » de
  l'[ADR-030](../../docs/adr/ADR-030-contrat-ameliorabilite.md) : deux, la capture pour les décisions
  et le journal pour les mesures. Les différés de l'ancien contrat restent dans
  [Différés du contrat d'améliorabilité — parking gated « après boucles réelles »](../0046-differes-contrat-ameliorabilite-parking.md).
  Le point 3 de
  [Cadrer toute la problématique des règles (mesure d'efficacité…)](../20260910155608287_problematique-regles-ezk-typologie-verification-mesure.md),
  la mesure d'efficacité des règles, trouve ici son premier outil.
- **Taille.** 6 critères, une surface : la commande. La fiche reste entière. Sans verdict, le champ
  `promesse:` ne sert à rien. Sans `show`, la clôture, la rétro et mission control n'ont rien à lire.
- **Priorité.** P1, donnée par le plan de la milestone.


## Validation

| Modalité | Statut |
|---|---|
| Tests (vitest) | ✅ 3088/3088 |
| Suites bash | ✅ 52/52 |
| Lint + typecheck | ✅ |
| Revue adverse ezk-reviewer | ✅ GO (après 2 NO-GO corrigés) |
| Before / after (UI) | N.A. — commande de la méthode, aucun écran |
