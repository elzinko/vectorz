---
id: "20261212140709747"
title: "Les sondes du travail de sprint, et la conversion des promesses restantes"
type: feature
priority: P2
product: mega-city
milestone: promesses-mesurees
labels: [mesure]
status: ready
blocked:
depends: ["20261212140709207", "20261212140709636"]
pr:
evidence: none # commande de la méthode, aucun écran
created: 2026-12-12
split_from: "0165"
---

# 20261212140709747 — Les sondes du travail de sprint, et la conversion des promesses restantes

**En clair.** Cinq décisions de rétro disent en une phrase comment on saura qu'elles ont marché, mais
rien ne le vérifie. Cette fiche choisit pour chacune la trace qui la montre vraiment, après l'avoir lue
sur de vraies données. Trois deviennent des promesses jugées par une sonde, une par un agent, et la
dernière par le PO, avec sa raison écrite.

**Si tu arrives frais.** Le **portier** contrôle l'ouverture d'un sprint, `sprint.sh start`. S'il voit
du travail en cours ailleurs, il refuse, sauf **passage outre** accordé par le PO (`--override`).
Chaque branche a un **journal de sprint**, `<git-common-dir>/ezk/sprints/<branche>.md`.
Il vit dans le dossier de git : aucun commit ne le porte.
Sonde, métrique et promesse sont définies par
l'[ADR-091](../docs/adr/ADR-091-les-promesses-de-la-methode-se-mesurent.md). La sonde `transcripts` vient
de la fiche
[La sonde transcripts compte les commandes vraiment lancées par les agents](20261212140709636_sonde-transcripts.md).
Plus bas, un chemin qui commence par `src/` part de `products/mega-city/`.

## Contexte / Problème

Cinq phrases de mesure restent « à outiller » après les fiches des promesses et des transcripts :

| capture | action | la phrase `mesure:` |
|---|---|---|
| [2026-12-09](../docs/captures/2026-12-09-retro-run-process-et-regles.md) | 5 | « La fiche porte le cas daté du 2026-12-09 et passe « prête » avant le prochain run autonome. » |
| [2026-12-01](../docs/captures/2026-12-01-retro-run-donnees-justes.md) | 1 | « sur les 5 prochains runs, 0 blocage du portier causé par les propres stories du run, et 0 passage outre redemandé pour un dossier déjà tranché » |
| 2026-12-01 | 2 | « sur les 5 prochains runs, 0 développeur lancé avant un start réussi » |
| 2026-12-01 | 3 | « sur les 5 prochains runs, 0 gate rouge due à un délai dépassé sous la charge d'un autre run » |
| 2026-12-01 | 4 | « 0 instance de mission control de preuve encore ouverte à la fin d'un run » |

La fiche de l'action 5 est
[Le portier retient pour le run un passage outre déjà accordé sur le dossier d'une autre session](20261128120000208_portier-retient-un-passage-outre.md).
Les actions 2, 3 et 4 du 2026-12-01 ont donné trois règles : `development/ouvrir-le-sprint-avant-de-construire`,
`un-seul-run-construit-a-la-fois` et `arreter-instance-de-preuve`.

Les sources possibles ont été lues le 2026-12-12 sur le poste du PO. Heures en UTC.

- **Le passage outre ne se voit pas dans les transcripts.** Un run passe `--override` par précaution.
  La sortie de `sprint.sh start` est la même, que le portier ait alerté ou non. Seul le journal de
  sprint le dit : `sprint.sh` n'y écrit la note « Override du portier » que si le portier a vraiment
  alerté (ligne 379). Les journaux du poste portent 50 notes. 29 répètent une note du même jour, sur la
  même branche, pour les mêmes alertes. Le 2026-12-09, le run de `claude/awesome-wiles-fbbedd` a
  redemandé deux fois le passage outre de son premier sprint.
- **Le développeur lancé trop tôt se voit dans les transcripts.** Un développeur délégué est un appel à
  l'outil `Agent` avec `subagent_type: ezk-dev`. `sprint.sh` imprime `START: OPENED` puis
  `NEXT: stories` à l'ouverture, et `CLOSE: SEALED` ou `CLOSE: ABANDONED` puis `NEXT: session` à la
  clôture. Du 2026-09-30 au 2026-12-12 : 96 développeurs lancés, 21 hors d'un sprint ouvert. 15
  viennent du run « Mission control dit vrai », le 2026-12-01 entre 11:49 et 13:45. Son sprint ne
  s'est ouvert qu'à 16:02.
- **Le délai dépassé se voit dans les sorties, sa cause non.** Le journal de supervision ne voit pas
  les tests. Ses « gates » sont les points d'arrêt d'un run : entre deux sprints, aucune fiche prête,
  blocage, rétro. Il note leur issue, 156 `ok`, 51 `attention` et 1 `failed`, jamais un test. Il ne voit
  pas non plus les sessions qui ne se déclarent pas à lui. Les transcripts, eux, gardent la ligne
  `Test timed out in 5000ms`. 54 sorties la portent depuis le 2026-07-17 ; 15 datent du 2026-12-01,
  dans deux sessions qui jouaient leur gate en même temps. Dire si la charge d'un autre run a causé un
  délai dépassé demande un jugement.
- **L'instance oubliée ne laisse aucune trace complète.** Les transcripts gardent des morceaux,
  comptés une fois par appel : 161 `preview_start`, 99 `preview_stop` et 94 `TaskStop`. S'y ajoutent
  des dizaines d'arrêts de `vite` ou de `cop1` par le shell, et 17 lancements de `cop1:dev` ou de
  `vite` en tâche de fond. Rien ne relie un lancement à son arrêt.
- **La fiche du portier se lit dans git.** Son front-matter dit son statut et ses étiquettes, à chaque
  commit.

## Valeur

- Les deux captures n'ont plus aucune mesure « à outiller ».
- Quatre promesses tombent seules ou par un agent. Le PO n'en juge plus qu'une, et sait pourquoi.
- Les trois règles nées le 2026-12-01 reçoivent une promesse : elles deviennent retirables sur preuve.

## Proposition

**1. La sonde `backlog`, et la fiche du portier.** Un port pur dans `products/mega-city/src/core/`, un
adaptateur dans `src/io/`, sur le modèle de la sonde `fichiers`.

- C'est une sonde d'état. Elle lit chaque fiche de `fiches` au dernier commit avant la fin de la
  fenêtre, dans `features/` ou `features/done/`. Elle lit le front-matter avec `ficheFromText`, de
  `src/loaders/fiches.ts`.
- Elle compte une fiche dont le `status` n'est pas dans `statuts`, ou dont les `labels` n'ont pas
  `label`. Ses preuves sont les ids comptés.
- Une fiche absente de l'arbre rend « sans donnée », avec son id.

```yaml
id: fiche-du-portier-pas-prete
en_clair: La fiche du portier n'est pas prête, ou ne porte pas le cas de la rétro du 9 décembre.
sonde: backlog
parametres:
  fiches: ["20261128120000208"]
  statuts: [ready, shipped]
  label: "origine:retro-2026-12-09"
cas:
  rouge: cases/fiche-du-portier-pas-prete/rouge.json
  vert: cases/fiche-du-portier-pas-prete/vert.json
```

Le cas rouge est l'arbre du commit `ea504b54`, qui range la rétro : la fiche y est encore `idea`. Le
cas vert est l'arbre du commit `df8cedce` : la fiche y est `ready`, avec l'étiquette.

**2. La sonde `journaux-de-sprint`, et le passage outre redemandé.** C'est une septième sonde. Elle lit
`<git-common-dir>/ezk/sprints/**/*.md`, nommés comme le fait `sprintJournalPath`, dans
`src/io/now-state.ts`.

- Elle lit les notes `- Override du portier (ALERT points=…) — <raison> (<AAAA-MM-JJ>)`.
- Elle garde la branche du journal, la date et les points d'alerte. Elle ne garde jamais la raison.
- Une note compte si une note antérieure du même journal, du même jour, porte les mêmes points.
- Ses preuves valent `{ journal, date }`. Sans le dossier des journaux, elle rend « sans donnée ».

```yaml
id: passage-outre-repete
en_clair: Les passages outre redemandés le même jour, sur la même branche, pour les mêmes alertes.
sonde: journaux-de-sprint
parametres: {}
cas:
  rouge: cases/passage-outre-repete/rouge.json
  vert: cases/passage-outre-repete/vert.json
```

Le cas rouge est le journal de `claude/awesome-wiles-fbbedd` au soir du 2026-12-09 : trois notes,
points 2 et 3, qui comptent 2. Le cas vert réunit : une note suivie de sprints ouverts sans note ; deux
notes du même jour aux points différents ; deux notes aux mêmes points, deux jours différents.

**3. La lecture `agents`, et le développeur lancé hors sprint.** Elle s'ajoute aux deux lectures de la
sonde `transcripts`.

- Elle lit les appels aux outils `Agent` et `Task` dont `input.subagent_type` vaut `agent`.
- Un sprint est ouvert entre une ligne de sortie qui répond au motif `ouvre` et une ligne qui répond
  au motif `ferme`. Ces lignes se lisent comme dans la lecture `sorties` : blocs `tool_result`
  seulement, préfixe de numéro et codes de couleur retirés, motif ancré en début de ligne.
- La session regroupe son transcript et ceux de ses sous-agents. Les lignes se rangent par horodatage.
- Un lancement hors d'un sprint ouvert compte. Ses preuves valent `{ session, horodatage }`.
- Sans aucun lancement de `agent` dans la fenêtre, elle rend « sans donnée », avec la raison
  « aucun lancement de ezk-dev dans la fenêtre ». Un 0 sans lancement ne prouverait rien.

```yaml
id: developpeur-hors-sprint
en_clair: Les développeurs délégués lancés alors qu'aucun sprint n'est ouvert dans la session.
sonde: transcripts
parametres:
  lit: agents
  agent: ezk-dev
  ouvre: "^(START: OPENED|NEXT: stories)\\b"
  ferme: "^(CLOSE: (SEALED|ABANDONED)|NEXT: session)\\b"
cas:
  rouge: cases/developpeur-hors-sprint/rouge.json
  vert: cases/developpeur-hors-sprint/vert.json
```

`NEXT: stories` et `NEXT: session` comptent aussi : un `| tail -1` ne garde que la dernière ligne. Le
cas rouge est le run du 2026-12-01 : des développeurs lancés avant `START: OPENED`. Le cas vert part
d'un extrait réel de la session `45668612` : une ouverture, puis des développeurs lancés dans le
sprint. Il ajoute la même ouverture relue par `Read`, avec son préfixe de numéro.

**4. Le délai de test dépassé, jugé par un agent.**

```yaml
id: delai-de-test-depasse
en_clair: Les sorties d'outil où un test a dépassé son délai.
sonde: transcripts
parametres:
  lit: sorties
  motif: "^(Error: )?Test timed out in \\d+ ?ms"
cas:
  rouge: cases/delai-de-test-depasse/rouge.json
  vert: cases/delai-de-test-depasse/vert.json
```

Le cas rouge réunit les sorties du 2026-12-01. Le cas vert est une phrase qui cite
« Test timed out in 5000ms » au milieu d'une ligne, comme une fiche relue le 2026-11-04.

**5. Les cinq promesses.** Chaque action reçoit son champ `promesse:`. Les « 5 prochains runs »
deviennent 5 clôtures, comme l'ADR-091 le prévoit. « Avant le prochain run » devient 1 clôture.

| capture, action | métrique | seuil | fenêtre | départ | juge |
|---|---|---|---|---|---|
| 2026-12-09, 5 | `fiche-du-portier-pas-prete` | `max: 0` | 1 clôture | `decision` | `sonde` |
| 2026-12-01, 1 | `passage-outre-repete` | `max: 0` | 5 clôtures | livraison de la fiche du portier | `sonde` |
| 2026-12-01, 2 | `developpeur-hors-sprint` | `max: 0` | 5 clôtures | `decision` | `sonde` |
| 2026-12-01, 3 | `delai-de-test-depasse` | `max: 0` | 5 clôtures | `decision` | `agent` |
| 2026-12-01, 4 | aucune | aucun | 5 clôtures | `decision` | `po` |

Les deux raisons de juge :

```yaml
# 2026-12-01, action 3
      raison_juge: "La sonde trouve chaque test qui a dépassé son délai. Dire si la charge d'un autre run l'a causé demande un jugement."
# 2026-12-01, action 4
      raison_juge: "Aucune trace ne relie le lancement d'une instance de mission control à son arrêt. Le PO constate à la fin du run."
```

Si la fiche
[Les pages Rétro et Règle montrent le verdict à côté de la mesure](20261212140709528_verdict-a-cote-de-la-mesure.md)
est déjà livrée, les promesses des actions 2, 3 et 4 du 2026-12-01 nomment aussi leur règle, par sa
clé `regle:`.

**Ce qui ne change pas.** Aucune sonde `supervision` ni `comptes-rendus` ici : aucune de ces cinq
promesses n'en a besoin. Elles passent à la fiche
[Un projet déclare ses métriques, et une métrique en compose d'autres](20261212140709935_couche-projet-composition-metriques.md).

## Critères d'acceptation

- [ ] **La fiche du portier est mesurée.** La sonde `backlog` et la métrique
  `fiche-du-portier-pas-prete` sont au catalogue. Le cas rouge, l'arbre de `ea504b54`, compte 1. Le cas
  vert, l'arbre de `df8cedce`, compte 0. Une fiche absente rend « sans donnée ». L'action 5 du
  2026-12-09 porte sa promesse, et `ezk retro captures --check` l'accepte.
- [ ] **Un passage outre redemandé se compte.** La sonde `journaux-de-sprint` et la métrique
  `passage-outre-repete` sont au catalogue, avec les cas de la proposition. La raison d'une note ne
  sort jamais du journal. Sans dossier de journaux, la sonde rend « sans donnée ». L'action 1 du
  2026-12-01 porte sa promesse, qui part à la livraison de la fiche du portier.
- [ ] **Un développeur lancé hors sprint se compte.** La lecture `agents` et la métrique
  `developpeur-hors-sprint` sont au catalogue, avec les cas de la proposition. Sans aucun lancement
  dans la fenêtre, la sonde rend « sans donnée » avec sa raison. L'action 2 du 2026-12-01 porte sa
  promesse.
- [ ] **Un délai dépassé se compte, et un agent en juge la cause.** La métrique
  `delai-de-test-depasse` est au catalogue, avec les cas de la proposition. L'action 3 du 2026-12-01
  porte sa promesse, au juge `agent`, avec sa raison.
- [ ] **L'instance oubliée revient au PO.** L'action 4 du 2026-12-01 porte une promesse au juge `po`,
  sans métrique, avec sa raison. `ezk retro captures --check` accepte les deux captures.
- [ ] **Plus rien à outiller dans ces deux captures.** `ezk mesure check` ne liste plus aucune mesure
  « à outiller » dans la capture « données justes » du 2026-12-01, ni dans celle du 2026-12-09.
  Chacune des cinq promesses a un verdict, calculé selon les règles de la fiche
  [Une promesse de rétro porte sa métrique, et le mesureur rend son verdict](done/20261212140709207_promesse-de-retro-et-verdict.md).

## Comment vérifier

```bash
# 1. Les tests des sondes et des métriques, cas rouges et verts compris.
#    Les noms filtrent les fichiers de test que la fiche ajoute.
pnpm --dir products/mega-city test -- sonde-backlog journaux-de-sprint transcripts; echo "EXIT=$?"
# → EXIT=0

# 2. Les promesses sont bien formées dans les deux captures
ezk --root . retro captures --check docs/captures/2026-12-01-retro-run-donnees-justes.md; echo "EXIT=$?"
ezk --root . retro captures --check docs/captures/2026-12-09-retro-run-process-et-regles.md; echo "EXIT=$?"
# → EXIT=0, deux fois

# 3. Les verdicts des cinq promesses, et plus rien « à outiller » dans ces deux captures
t=$(mktemp -d)
ezk --root . mesure check --write --contexte essai; echo "EXIT=$?"
ezk --root . mesure show --json > "$t/show.json"; echo "EXIT=$?"
jq -c '.promesses[] | select(.id | test("2026-12-01-retro-run-donnees-justes.md#[1-4]$|2026-12-09-retro-run-process-et-regles.md#5$")) | [.id, .verdict]' "$t/show.json"
# → les verdicts de la liste ci-dessous
jq '[.a_outiller[] | select(.id | test("2026-12-01-retro-run-donnees-justes|2026-12-09-retro-run-process-et-regles"))] | length' "$t/show.json"
# → 0
rm docs/mesures/*-essai.json   # le relevé d'essai ne se committe pas

# 4. Sur le poste du PO seulement : les vrais chiffres, au relevé du 2026-12-12
ezk --root . mesure run passage-outre-repete --jusqu-a 2026-12-12 --json > "$t/outre.json"; echo "EXIT=$?"
jq .valeur "$t/outre.json"   # → 29, dont 2 le 2026-12-09
ezk --root . mesure run developpeur-hors-sprint --depuis 2026-09-30 --jusqu-a 2026-12-12 --json > "$t/dev.json"; echo "EXIT=$?"
jq .valeur "$t/dev.json"     # → 21
ezk --root . mesure run delai-de-test-depasse --depuis 2026-07-17 --jusqu-a 2026-12-12 --json > "$t/delai.json"; echo "EXIT=$?"
jq .valeur "$t/delai.json"   # → 54
```

Verdicts attendus, relevés le 2026-12-12 à 15 h UTC sur `main`. Depuis le départ du 2026-12-02, six
clôtures ont eu lieu : les sprints 106 à 111.

- action 5 du 2026-12-09 : « tenue ». Le départ tombe le 2026-12-10 à 0 h. La fenêtre d'une clôture
  se ferme à la deuxième clôture après lui, celle du sprint 110. La fiche est prête, avec son
  étiquette, depuis le 2026-12-09 à 23 h 28, heure de Paris.
- action 1 du 2026-12-01 : « pas commencée », car la fiche du portier n'est pas livrée.
- action 2 : « sans donnée ». Aucun développeur délégué n'a été lancé depuis le départ.
- actions 3 et 4 : « à juger ». La fenêtre de cinq clôtures s'est fermée à la sixième, celle du
  sprint 111.

## Glossaire

- `portier` — le contrôle que `sprint.sh start` joue avant d'ouvrir un sprint.
- `passage outre` — l'accord du PO qui ouvre le sprint malgré une alerte du portier (`--override`).
- `journal de sprint` — le fichier `<git-common-dir>/ezk/sprints/<branche>.md`, jamais committé, qui
  garde les sprints d'une branche et les notes du portier.
- `développeur délégué` — un sous-agent `ezk-dev`, lancé par l'outil `Agent`.
- `sonde d'état` — une sonde qui lit l'état à la fin de la fenêtre, pas les événements de la fenêtre.
- `clôture` — la fin d'un sprint ; son compte rendu, `docs/sprints/*.json`, date l'horloge.

## Notes / décisions

- **Le nom de la fiche ne suit plus son contenu.** Le slug réservé parle de supervision et de comptes
  rendus. Les vraies données ont désigné d'autres sources : le journal de sprint, les transcripts et
  git. Construire ici les sondes `supervision` et `comptes-rendus` sans métrique qui les utilise
  laisserait du code mort. Elles passent à la fiche de la couche projet, avec leurs exemples de
  l'ADR-091. La fiche [Le juge agent rend un verdict cité et vérifié](20261212140710047_juge-agent-verdict-cite.md)
  attend d'ici un adaptateur de supervision pour ses citations : il viendra avec la couche projet.
- **Une septième sonde précise l'ADR.** Le tableau des sondes de l'ADR-091 n'a pas `journaux-de-sprint`.
  L'ADR permet d'en ajouter : une sonde respecte le même contrat. Preuve que les autres sources ne
  suffisent pas : la sortie de `sprint.sh start` est la même avec ou sans alerte, et les comptes rendus
  `docs/sprints/*.json` ne gardent aucun passage outre.
- **Le journal de supervision compte bien des runs.** L'ADR-091 écrit qu'aucune trace ne compte les
  runs autonomes. Or `.supervision/runs/*/events.jsonl`, dans le checkout principal, ignoré par git,
  garde 94 runs. Leurs événements `run.started` portent la méthode : 60 `ezk-product-build`, 23
  `ezk-sprint`, 10 `ezk-product-builder`, 1 `supervision-demo`. Le compte est partiel : une session qui
  ne se déclare pas n'y figure pas. Les fenêtres restent donc en clôtures. Une horloge `runs` est une
  piste pour la couche projet.
- **L'action 5 suit une approximation.** La phrase dit « avant le prochain run autonome ». La règle de
  départ de la fiche des promesses commence au lendemain de la décision, à 0 h. Or la rétro a été
  rangée le 2026-12-09 à 22 h 34, heure de Paris. Le sprint 109 s'est ouvert à 22 h 38, et la fiche
  n'est passée prête qu'à 23 h 28. Si ce sprint compte comme « le prochain run autonome », la promesse
  est ratée en lecture stricte. Au PO de dire si l'approximation lui va.
- **Une sonde d'état peut faire tomber « ratée » trop tôt.** Avec un seuil `max`, un relevé manuel pris
  avant la première clôture verrait une fiche pas encore prête, et la promesse tomberait. Le cas ne se
  pose pas ici : la fiche est prête avant le départ. L'étiquette `origine:retro-2026-12-09` tient lieu
  de « porte le cas daté » ; la fiche l'a reçue au commit `ea504b54`.
- **Approximation de « dossier déjà tranché ».** La métrique lit « les mêmes points d'alerte, le même
  jour, sur la même branche ». La note du journal ne nomme pas les dossiers : seule sa raison, écrite
  librement, le fait, et la sonde ne la garde pas. Deux dossiers différents aux mêmes points comptent
  donc comme une redemande.
- **La moitié de l'action 1 n'est pas mesurée.** Un refus du portier n'écrit rien dans le journal. Le
  « blocage causé par les propres stories du run » ne se compte donc pas ici. Le critère de la fiche du
  portier le garde par un test : « Une branche de story dont l'id est dans le lot ne bloque pas
  l'ouverture de ce lot ». Le jour sert de mesure du run : les notes n'ont pas d'heure.
- **Piste pour cette moitié : les refus se lisent dans les transcripts.** `sprint.sh start` imprime
  `START: REFUSED gate=ALERT`, puis le bloc du portier. Ce bloc nomme chaque dossier signalé et sa
  branche. Le poste en garde 9, le dernier le 2026-12-12 à 14:40:08. Dire si une branche signalée est
  une story du lot demande de croiser ce bloc avec le lot de la commande. Ce croisement sort de cette
  fiche.
- **Angles morts de `developpeur-hors-sprint`.** Un `start` lancé en tâche de fond dont la sortie n'est
  jamais relue n'ouvre rien aux yeux de la sonde : le 2026-12-01 à 10:41:07, un développeur de la
  session `45668612` compte ainsi à tort. Surtout, depuis le départ du 2026-12-02, aucun développeur
  délégué n'a été lancé : les six sous-agents lancés depuis sont des `ezk-reviewer`. Les runs
  construisent sans déléguer. D'où « sans donnée » plutôt qu'un 0 qui ferait croire la règle tenue.
  C'est une précision du modèle : une population vide rend « sans donnée ».
- **Le juge agent avant sa fiche.** Tant que la fiche du juge agent n'est pas livrée, l'action 3 passe
  « à juger » à la fin de sa fenêtre, comme la fiche des promesses le prévoit. Quand elle sera livrée,
  la métrique recevra sa question fermée : « Ce délai dépassé vient-il de la charge d'un autre run sur
  la machine ? ». Depuis la décision, aucune sortie ne porte de délai dépassé.
- **Une trace pour l'action 4, proposée.** À chaque clôture, le compte rendu pourrait noter les
  instances de mission control encore ouvertes. Une sonde `comptes-rendus` les lirait, et le juge
  passerait de `po` à `sonde`. La piste est rangée dans la fiche de la couche projet.
- **La clé `regle:`.** La fiche des pages Rétro et Règle demande que les promesses des actions 2 à 4
  nomment leur règle. Cette clé n'existe qu'avec elle, et elle ne dépend pas de cette fiche-ci. Ids à
  poser : `development/ouvrir-le-sprint-avant-de-construire`, `un-seul-run-construit-a-la-fois`,
  `arreter-instance-de-preuve`. Si cette fiche-ci est livrée la première, la clé attend celle des
  pages.
- **Fait vérifié : une promesse au juge `po` peut se passer de métrique.** La fiche des promesses ne
  rend `metrique` et `seuil` obligatoires que pour le juge `sonde`.
